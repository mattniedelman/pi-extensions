import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
  // Ambient AWS credentials must not make direct Bedrock models available in Pi.
  // An explicit empty list replaces the built-in provider catalog.
  pi.registerProvider("amazon-bedrock", { models: [] });
}
