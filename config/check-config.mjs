import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const settings = JSON.parse(await readFile(join(root, "config/settings.json"), "utf8"));
const mcp = JSON.parse(await readFile(join(root, "config/mcp.json"), "utf8"));
const thirdParty = JSON.parse(await readFile(join(root, "config/third-party.json"), "utf8"));
const agents = await readdir(join(root, "agents"));

if (settings.skills) throw new Error("top-level deployed skill paths must not be configured");
const configJson = (await readdir(join(root, "config"))).filter((name) => name.endsWith(".json"));
for (const name of configJson) {
  const text = await readFile(join(root, "config", name), "utf8");
  if (/\/(?:home|Users|root)\/|\b[A-Za-z]:\\\\/.test(text)) throw new Error(`machine-specific absolute path found in config/${name}`);
}
if (settings.litellm?.providers?.litellm?.baseUrl !== "https://tools.dev.imprivata.cloud/litellm-poc") {
  throw new Error("unexpected LiteLLM gateway configuration");
}

const sources = settings.packages ?? [];
if (!sources.some((entry) => typeof entry === "object" && entry.source === "~/.local/share/pi-extensions/pi-config-v1")) {
  throw new Error("local pi-extensions package declaration is missing");
}

const localEgm = sources.find((entry) => typeof entry === "object" && entry.source?.includes("elephant-goldfish-model"));
if (!localEgm) throw new Error("EGM package declaration is missing");
if (!localEgm.skills?.includes("skills/egm-draft/SKILL.md")) {
  throw new Error("upstream egm-draft is not exposed");
}
if (!localEgm.skills?.includes("skills/egm-review/SKILL.md")) {
  throw new Error("upstream egm-review is not exposed");
}
if (localEgm.skills.some((path) => path.includes("egm-brainstorm"))) {
  throw new Error("upstream egm-brainstorm must stay excluded");
}
// Apache-2.0 section 4: every EGM-derived file needs a change notice in third-party.md.
const attribution = await readFile(join(root, "config/third-party.md"), "utf8");
const derived = [...(await readdir(join(root, "agents"))).filter((name) => name.startsWith("egm-")).map((name) => `agents/${name}`), "skills/egm-brainstorm/SKILL.md"];
for (const file of derived) {
  if (!attribution.includes(`| \`${file}\` |`)) throw new Error(`${file} is missing from the EGM-derived files list in config/third-party.md`);
}
const localPackage = sources.find((entry) => typeof entry === "object" && entry.source === "~/.local/share/pi-extensions/pi-config-v1");
// Package skill filters match manifest file paths; a bare "skills" directory matches nothing.
// Extensions load by explicit path so new packages never load implicitly.
const localExtensions = ["packages/rlm/index.ts", "packages/cache-status/index.ts", "packages/beads-reminder/index.ts"];
if (JSON.stringify(localPackage?.extensions) !== JSON.stringify(localExtensions)) {
  throw new Error(`config package must load exactly: ${localExtensions.join(", ")}`);
}
if (sources.some((entry) => (typeof entry === "string" ? entry : entry.source).includes("rlm-kernel-v1"))) {
  throw new Error("rlm-kernel-v1 is retired; extensions load from the config package");
}
if (JSON.stringify(localPackage?.skills) !== JSON.stringify(["skills/egm-brainstorm/SKILL.md"])) {
  throw new Error("local collaborative egm-brainstorm skill is not selected");
}
if (settings.packages.some((entry) => typeof entry === "string" && entry.includes("elephant-goldfish-model"))) {
  throw new Error("EGM is declared more than once");
}
// Exact versions live in settings.json and third-party.json only; the inventory check below ties them together.
if (!settings.packages.some((entry) => typeof entry === "string" && entry.startsWith("npm:pi-open-agents@"))) throw new Error("pi-open-agents is missing");
if (settings.packages.some((entry) => typeof entry === "string" && /^npm:(?:@[^/]+\/)?pi-subagents(?:@|$)/.test(entry))) {
  throw new Error("a competing pi-subagents runner is configured");
}
if (settings.subagents) throw new Error("obsolete Nicobailon settings remain");
// pi-vigilant defers the first hostRetryBudget (3) retryable failures to Pi's own retry.
if (settings.retry?.enabled === false) throw new Error("Pi retry must stay enabled; pi-vigilant relies on it for transient errors");
// Remote packages must be exactly pinned and match third-party.json in both directions.
const exactPin = /^(?:npm:(?:@[^/@]+\/)?[^/@]+@\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?|git:[^@]+@[0-9a-f]{40})$/;
const inventory = new Set(thirdParty.packages.map((entry) => (entry.revision ? `${entry.source}@${entry.revision}` : entry.source)));
const remote = new Set();
for (const source of sources.map((entry) => (typeof entry === "string" ? entry : entry.source))) {
  if (source.startsWith("~/")) continue;
  if (!exactPin.test(source)) throw new Error(`package is not an exact npm version or git commit: ${source}`);
  if (!inventory.has(source)) throw new Error(`package missing from third-party.json: ${source}`);
  remote.add(source);
}
for (const source of inventory) {
  if (!remote.has(source)) throw new Error(`third-party.json lists a package settings.json does not load: ${source}`);
}
const expectedAgents = [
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
  "egm-style",
  "egm-synthesizer",
  "egm-zoom-out"
];
const agentNames = agents.map((name) => name.replace(/\.md$/, ""));
if (agents.length !== expectedAgents.length || expectedAgents.some((name) => !agentNames.includes(name))) {
  throw new Error(`expected ${expectedAgents.length} versioned agent roles (${expectedAgents.join(", ")}), found ${agents.length}`);
}

for (const name of expectedAgents) {
  const content = await readFile(join(root, "agents", `${name}.md`), "utf8");
  const header = content.split("\n---", 2)[0];
  if (!/^mode: subagent$/m.test(header)) throw new Error(`${name}: subagent mode missing`);
  const model = "litellm/us.openai.gpt-6.1-sol";
  if (!header.includes(`model: ${model}\n`)) throw new Error(`${name}: exact role model changed`);
  if (!settings.enabledModels.includes(model)) throw new Error(`${name}: role model is not enabled`);
  if (!/^thinking: medium$/m.test(header)) throw new Error(`${name}: thinking level missing`);
  const promptMode = name.startsWith("egm-") ? "replace-all" : "replace";
  if (!header.includes(`systemPrompt: ${promptMode}`)) throw new Error(`${name}: prompt mode changed`);
  if (content.includes("[pi-warden:") || content.includes("Full output: /tmp/pi-warden")) {
    throw new Error(`${name}: corrupted recovery notice in prompt`);
  }
  if (name.startsWith("egm-") && content.length < 2500) throw new Error(`${name}: EGM prompt missing`);
  // Goldfish reviewers are read-only by contract; shell access would let them change the workspace.
  if (name.startsWith("egm-") && /^tools:.*\bbash\b/m.test(header)) throw new Error(`${name}: EGM role must not have bash`);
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
if (!settings.packages.some((entry) => typeof entry === "string" && entry.startsWith("npm:pi-provider-litellm@"))) {
  throw new Error("ambient child LiteLLM provider is missing");
}

const credentialPatterns = [
  /\bsk-[A-Za-z0-9_-]{20,}/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
  /"(?:apiKey|accessToken|clientSecret|bearerToken|password)"\s*:\s*"[^"$]/,
  /"Authorization"\s*:\s*"(?!(?:Bearer\s+)?\$\{)[^"]+"/i,
  /\bBearer\s+(?!\$\{)[A-Za-z0-9._~+\/=-]{16,}/,
];
const scanned = [
  ...(await readdir(join(root, "config"))).map((name) => join("config", name)),
  ...agents.map((name) => join("agents", name)),
];
for (const file of scanned) {
  const text = await readFile(join(root, file), "utf8");
  const hit = credentialPatterns.find((pattern) => pattern.test(text));
  if (hit) throw new Error(`credential-like value in ${file}: ${hit}`);
}

console.log(`config checks passed: ${agents.length} Pi Open Agents roles, restored EGM prompts, pinned EGM overlay, credential-free config`);
