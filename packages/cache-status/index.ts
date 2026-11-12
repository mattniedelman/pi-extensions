import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { summarize } from "./stats.mjs";

// Warning below the editor when consecutive Claude calls have no prompt-cache activity.

const KEY = "cache";

export default function (pi: ExtensionAPI) {
  const update = (ctx: ExtensionContext, latest?: any) => {
    const msgs: any[] = [];
    for (const e of ctx.sessionManager.getBranch() as any[]) {
      if (e.type === "message" && e.message.role === "assistant") msgs.push(e.message);
    }
    // message_end can fire before the entry is saved to the branch.
    if (latest?.role === "assistant" && msgs[msgs.length - 1]?.timestamp !== latest.timestamp) msgs.push(latest);

    const s = summarize(msgs);
    if (!s?.noCache) return ctx.ui.setWidget(KEY, undefined);

    ctx.ui.setWidget(KEY, [ctx.ui.theme.fg("error", "NO CACHE")], { placement: "belowEditor" });
  };

  pi.on("session_start", (_e, ctx) => update(ctx));
  pi.on("session_tree", (_e, ctx) => update(ctx));
  pi.on("message_end", (e, ctx) => update(ctx, e.message));
}
