import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

type LiteLLMConfig = { gatewayRoot: string };

const config = JSON.parse(
  readFileSync(fileURLToPath(new URL("../config/litellm.json", import.meta.url)), "utf8"),
) as LiteLLMConfig;

export default function (_pi: ExtensionAPI) {
  process.env.LITELLM_BASE_URL = config.gatewayRoot;
}
