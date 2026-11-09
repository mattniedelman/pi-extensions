import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI, ExtensionCommandContext, Theme } from "@earendil-works/pi-coding-agent";
import { Key, matchesKey, parseKey, truncateToWidth } from "@earendil-works/pi-tui";

type Action = {
  key: string;
  label: string;
  detail?: string;
  run: (ctx: ExtensionCommandContext) => Promise<void> | void;
};

const THINKING_LEVELS = ["off", "minimal", "low", "medium", "high", "xhigh", "max"] as const;

type ThinkingLevel = (typeof THINKING_LEVELS)[number];

type Node = {
  key: string;
  label: string;
  detail?: string;
  children?: Node[];
  action?: Action["run"];
};

const agentDir = () => process.env.PI_CODING_AGENT_DIR || join(homedir(), ".pi", "agent");

async function selectModel(pi: ExtensionAPI, ctx: ExtensionCommandContext): Promise<void> {
  const models = ctx.modelRegistry.getAvailable();
  if (models.length === 0) {
    ctx.ui.notify("No authenticated models are available", "warning");
    return;
  }

  const labels = models.map((model) => `${model.provider}/${model.id}${model.name ? ` - ${model.name}` : ""}`);
  const selected = await ctx.ui.select("Select model", labels);
  if (!selected) return;

  const model = models[labels.indexOf(selected)];
  if (!model) return;
  const changed = await pi.setModel(model);
  ctx.ui.notify(changed ? `Model: ${model.provider}/${model.id}` : `Could not authenticate ${model.provider}`, changed ? "info" : "warning");
}

async function selectThinkingLevel(pi: ExtensionAPI, ctx: ExtensionCommandContext): Promise<void> {
  if (!ctx.model?.reasoning) {
    ctx.ui.notify("The current model does not support thinking levels", "warning");
    return;
  }

  const supported = THINKING_LEVELS.filter((level) => {
    const map = ctx.model?.thinkingLevelMap;
    return level === "off" || !map || map[level] !== null;
  });
  const selected = await ctx.ui.select(`Thinking level (current: ${pi.getThinkingLevel()})`, [...supported]);
  if (!selected || !supported.includes(selected as ThinkingLevel)) return;
  pi.setThinkingLevel(selected as ThinkingLevel);
  ctx.ui.notify(`Thinking: ${selected}`, "info");
}

async function openFile(ctx: ExtensionCommandContext, path: string): Promise<void> {
  const editor = process.env.VISUAL || process.env.EDITOR || "vi";
  const [command, ...args] = editor.trim().split(/\s+/);
  if (!command) return;

  await ctx.ui.custom<void>((tui, _theme, _keybindings, done) => {
    tui.stop();
    const result = spawnSync(command, [...args, path], { stdio: "inherit", env: process.env });
    tui.start();
    tui.requestRender(true);
    if (result.error) ctx.ui.notify(`Could not open ${path}: ${result.error.message}`, "error");
    done();
    return { render: () => [], invalidate: () => {} };
  });
}

class LeaderMenu {
  private path: Node[] = [];

  constructor(
    private readonly theme: Theme,
    private readonly root: Node[],
    private readonly done: (value: undefined) => void,
    private readonly run: (action: Action["run"]) => Promise<void>,
  ) {}

  private options(): Node[] {
    return this.path.at(-1)?.children ?? this.root;
  }

  handleInput(data: string): void {
    if (matchesKey(data, Key.escape)) {
      this.done(undefined);
      return;
    }
    if (matchesKey(data, Key.backspace) || matchesKey(data, Key.left)) {
      if (this.path.length === 0) this.done(undefined);
      else this.path.pop();
      return;
    }

    const key = parseKey(data) ?? (data.length === 1 ? data.toLowerCase() : undefined);
    if (!key) return;

    const option = this.options().find((item) => item.key === key.toLowerCase());
    if (!option) return;
    if (option.children) {
      this.path.push(option);
      return;
    }
    if (option.action) void this.run(option.action);
  }

  render(width: number): string[] {
    const options = this.options();
    const breadcrumb = ["Leader", ...this.path.map((item) => item.label)].join(" > ");
    const line = (text: string) => truncateToWidth(text, width);
    const rows = options.flatMap((option) => [
      `  ${this.theme.bold(this.theme.fg("accent", option.key))}  ${option.label}`,
      option.detail ? `       ${this.theme.fg("dim", option.detail)}` : [],
    ]);

    return [
      line(this.theme.bold(this.theme.fg("accent", ` ${breadcrumb} `))),
      "",
      ...rows.flat().filter((row): row is string => typeof row === "string"),
      "",
      line(this.theme.fg("dim", "press a key to navigate or act - backspace up - esc close")),
    ].map(line);
  }

  invalidate(): void {}
}

export default function (pi: ExtensionAPI) {
  const dir = agentDir();
  const root: Node[] = [
    {
      key: "c",
      label: "config",
      detail: "navigate Pi configuration",
      children: [
        { key: "s", label: "settings.json", detail: "open Pi settings", action: (ctx) => openFile(ctx, join(dir, "settings.json")) },
        { key: "k", label: "keybindings.json", detail: "open custom keybindings", action: (ctx) => openFile(ctx, join(dir, "keybindings.json")) },
        { key: "a", label: "AGENTS.md", detail: "open agent instructions", action: (ctx) => openFile(ctx, join(dir, "AGENTS.md")) },
      ],
    },
    {
      key: "s",
      label: "session",
      detail: "start or navigate sessions",
      children: [
        { key: "n", label: "new session", action: () => pi.sendUserMessage("/new", { expandPromptTemplates: true }) },
        { key: "r", label: "resume session", action: () => pi.sendUserMessage("/resume", { expandPromptTemplates: true }) },
        { key: "t", label: "session tree", action: () => pi.sendUserMessage("/tree", { expandPromptTemplates: true }) },
        { key: "c", label: "compact context", detail: "summarize the current session", action: (ctx) => ctx.compact() },
      ],
    },
    {
      key: "m",
      label: "select model",
      detail: "choose the active model",
      action: (ctx) => selectModel(pi, ctx),
    },
    {
      key: "t",
      label: "thinking level",
      detail: "choose the current model's reasoning level",
      action: (ctx) => selectThinkingLevel(pi, ctx),
    },
    {
      key: "u",
      label: "tools",
      detail: "change tool output display",
      children: [
        { key: "e", label: "toggle expanded output", action: (ctx) => ctx.ui.setToolsExpanded(!ctx.ui.getToolsExpanded()) },
      ],
    },
    {
      key: "h",
      label: "help",
      detail: "inspect shortcuts and reload resources",
      children: [
        { key: "h", label: "hotkeys", detail: "show active keybindings", action: () => pi.sendUserMessage("/hotkeys", { expandPromptTemplates: true }) },
        { key: "r", label: "reload", detail: "reload config and extensions", action: (ctx) => ctx.reload() },
      ],
    },
  ];

  const open = async (ctx: ExtensionCommandContext) => {
    if (ctx.mode !== "tui") {
      ctx.ui.notify("Leader menu requires interactive TUI mode", "warning");
      return;
    }
    await ctx.ui.custom<void>((tui, theme, _keybindings, done) => {
      const menu = new LeaderMenu(theme, root, done, async (action) => {
        done(undefined);
        await action(ctx);
      });
      return {
        render: (width: number) => menu.render(width),
        handleInput: (data: string) => {
          menu.handleInput(data);
          tui.requestRender();
        },
        invalidate: () => menu.invalidate(),
      };
    }, { overlay: true, overlayOptions: { width: "70%", anchor: "top-right", margin: 2 } });
  };

  pi.registerShortcut(Key.ctrl("space"), {
    description: "Open leader menu",
    handler: open,
  });

  pi.registerCommand("leader", {
    description: "Open the configuration and session leader menu",
    handler: open,
  });
}
