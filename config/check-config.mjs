import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname);
const settings = JSON.parse(await readFile(join(root, "config/settings.json"), "utf8"));
const mcp = JSON.parse(await readFile(join(root, "config/mcp.json"), "utf8"));
const litellm = JSON.parse(await readFile(join(root, "config/litellm.json"), "utf8"));
const agents = await readdir(join(root, "agents"));

if (settings.skills) throw new Error("top-level deployed skill paths must not be configured");
if (JSON.stringify(settings).includes("/home/") || JSON.stringify(settings).includes("/Users/")) {
  throw new Error("machine-specific absolute path found in settings");
}
if (settings.litellm?.providers?.litellm?.baseUrl !== undefined) {
  throw new Error("LiteLLM gateway must be sourced by the local environment extension");
}
if (litellm.gatewayRoot !== "https://tools.dev.imprivata.cloud/litellm-poc" ||
    Object.keys(litellm).length !== 1) {
  throw new Error("unexpected LiteLLM gateway configuration");
}

const sources = settings.packages ?? [];
if (!sources.some((entry) => typeof entry === "object" && entry.source === "~/.local/share/pi-extensions/pi-config-v1")) {
  throw new Error("local pi-extensions package declaration is missing");
}

const localEgm = sources.find((entry) => typeof entry === "object" && entry.source?.includes("elephant-goldfish-model"));
if (!localEgm) throw new Error("EGM package declaration is missing");
if (localEgm.source !== "git:github.com/google/elephant-goldfish-model@b7d9e2706fb96314a0a3123684f53cedd97e7d79") {
  throw new Error(`EGM revision is not pinned as expected: ${localEgm.source}`);
}
if (!localEgm.skills?.includes("skills/egm-draft/SKILL.md")) {
  throw new Error("upstream egm-draft is not exposed");
}
if (!localEgm.skills?.includes("skills/egm-review/SKILL.md")) {
  throw new Error("upstream egm-review is not exposed");
}
const localPackage = sources.find((entry) => typeof entry === "object" && entry.source === "~/.local/share/pi-extensions/pi-config-v1");
if (!localPackage?.skills?.includes("skills")) {
  throw new Error("local package skill root is missing");
}
if (settings.packages.some((entry) => typeof entry === "string" && entry.includes("elephant-goldfish-model"))) {
  throw new Error("EGM is declared more than once");
}
if (!settings.packages.includes("npm:pi-open-agents@0.1.32")) throw new Error("pi-open-agents pin is missing");
if (settings.packages.some((entry) => typeof entry === "string" && /^npm:(?:@[^/]+\/)?pi-subagents(?:@|$)/.test(entry))) {
  throw new Error("a competing pi-subagents runner is configured");
}
if (settings.subagents) throw new Error("obsolete Nicobailon settings remain");
if (!settings.packages.includes("npm:pi-warden@2.6.1")) throw new Error("pi-warden pin is missing");
const expectedAgents = [
  "Explore",
  "ralph-design-review",
  "ralph-explore",
  "ralph-implement",
  "ralph-plan",
  "ralph-spec-review",
  "egm-codebase-details",
  "egm-comprehension",
  "egm-design",
  "egm-implementation-readiness",
  "egm-inventive-catalyst",
  "egm-structural",
  "egm-synthesizer",
  "egm-zoom-out"
];
const agentNames = agents.map((name) => name.replace(/\.md$/, ""));
if (agents.length !== expectedAgents.length || expectedAgents.some((name) => !agentNames.includes(name))) {
  throw new Error(`expected ${expectedAgents.length} versioned agent roles (${expectedAgents.join(", ")}), found ${agents.length}`);
}

const localEnvironmentExtension = join(root, "extensions/litellm-env.ts");
await readFile(localEnvironmentExtension, "utf8");
if (localPackage.extensions?.includes("extensions/litellm-bedrock-compat.ts")) {
  throw new Error("obsolete LiteLLM compatibility extension is still configured");
}
const expectedLiteLLMExtensions = [
  "~/.local/share/pi-extensions/pi-config-v1/extensions/litellm-env.ts",
];
const mainExtensions = settings.extensions ?? [];
if (mainExtensions[0] !== expectedLiteLLMExtensions[0]) {
  throw new Error("main LiteLLM environment must load first");
}
for (const name of expectedAgents) {
  const content = await readFile(join(root, "agents", `${name}.md`), "utf8");
  const header = content.split("\n---", 2)[0];
  if (!/^mode: subagent$/m.test(header)) throw new Error(`${name}: subagent mode missing`);
  const model = name === "Explore" ? "litellm/us.anthropic.claude-haiku-5-5" : "litellm/us.openai.gpt-6.1-sol";
  if (!header.includes(`model: ${model}\n`)) throw new Error(`${name}: exact role model changed`);
  if (!settings.enabledModels.includes(model)) throw new Error(`${name}: role model is not enabled`);
  if (!/^thinking: medium$/m.test(header)) throw new Error(`${name}: thinking level missing`);
  const promptMode = name.startsWith("egm-") ? "replace-all" : "replace";
  if (!header.includes(`systemPrompt: ${promptMode}`)) throw new Error(`${name}: prompt mode changed`);
  if (content.includes("[pi-warden:") || content.includes("Full output: /tmp/pi-warden")) {
    throw new Error(`${name}: corrupted recovery notice in prompt`);
  }
  if (name.startsWith("egm-") && content.length < 2500) throw new Error(`${name}: EGM prompt missing`);
  if (/^tools:.*\bcodemode\b/m.test(header) && !header.includes('"mcp__*": deny')) {
    throw new Error(`${name}: MCP exclusion missing`);
  }
  // These aliases share the read category and would deny ordinary file reads too.
  if (/^  (?:list_mcp_resources|read_mcp_resource): deny$/m.test(header)) {
    throw new Error(`${name}: resource alias blocks ordinary reads`);
  }
  if (/systemPromptMode:|inheritSkills:|allowNestedSubagents:|defaultContext:/m.test(header)) {
    throw new Error(`${name}: obsolete Nicobailon fields remain`);
  }
}
if (!settings.packages.includes("npm:pi-provider-litellm@4.4.1")) {
  throw new Error("ambient child LiteLLM provider is missing");
}

const serialized = JSON.stringify({ settings, mcp, litellm });
for (const secret of ["accessToken", "apiKey", "clientSecret", "bearerToken", "sk-"]) {
  if (serialized.includes(secret)) throw new Error(`credential marker found in config: ${secret}`);
}

console.log(`config checks passed: ${agents.length} Pi Open Agents roles, restored EGM prompts, pinned EGM overlay, credential-free config`);
