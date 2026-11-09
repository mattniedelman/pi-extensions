import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

type LiteLLMConfig = {
  gatewayRoot: string;
  removePromptCacheKey: boolean;
  hoistToolResultImages: boolean;
};

type Item = Record<string, unknown>;

const config = JSON.parse(
  readFileSync(fileURLToPath(new URL("../config/litellm.json", import.meta.url)), "utf8"),
) as LiteLLMConfig;
const gatewayBaseUrl = `${config.gatewayRoot.replace(/\/$/, "")}/v1`;

const isRecord = (value: unknown): value is Item =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isImage = (value: unknown) => isRecord(value) && value.type === "input_image";

function hoistToolResultImages(input: unknown[]): unknown[] | undefined {
  const out: unknown[] = [];
  let pending: unknown[] = [];
  let changed = false;
  const flush = () => {
    if (pending.length === 0) return;
    out.push({
      role: "user",
      content: [{ type: "input_text", text: "Attached image(s) from tool result:" }, ...pending],
    });
    pending = [];
  };
  for (const item of input) {
    const isToolOutput = isRecord(item) && item.type === "function_call_output";
    if (!isToolOutput) flush();
    if (isToolOutput && Array.isArray(item.output) && item.output.some(isImage)) {
      const rest = item.output.filter((part) => !isImage(part));
      pending.push(...item.output.filter(isImage));
      out.push({ ...item, output: rest.length > 0 ? rest : "(see attached image)" });
      changed = true;
      continue;
    }
    out.push(item);
  }
  flush();
  return changed ? out : undefined;
}

export default function (pi: ExtensionAPI) {
  pi.on("before_provider_request", (event, ctx) => {
    if (ctx.model?.provider !== "litellm" || ctx.model.api !== "openai-responses") return;
    if (ctx.model.baseUrl !== gatewayBaseUrl) return;
    if (!isRecord(event.payload)) return;
    const payload = event.payload;
    let copy: Item | undefined;
    if (config.removePromptCacheKey && Object.hasOwn(payload, "prompt_cache_key")) {
      copy = { ...payload };
      delete copy.prompt_cache_key;
    }
    const input = config.hoistToolResultImages && Array.isArray(payload.input)
      ? hoistToolResultImages(payload.input)
      : undefined;
    if (input) copy = { ...(copy ?? payload), input };
    return copy;
  });
}
