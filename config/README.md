# Pi configuration source

This directory contains durable, credential-free Pi configuration. It is deployed into `~/.pi/agent` by the mise dotfiles repository.

- `AGENTS.md` is the global Pi agent instruction file, deployed to `~/.pi/agent/AGENTS.md`.
- `settings.json` is the effective personal Pi settings baseline, including exact third-party package pins and the EGM overlay.
- `mcp.json` contains server declarations and tool exposure policy only. OAuth state and credentials remain in `~/.pi/agent/mcp-auth.json`.
- `third-party.json` is the machine-readable dependency inventory.
- The LiteLLM gateway URL is `litellm.providers.litellm.baseUrl` in `settings.json`; credentials remain in Pi runtime state.
- `third-party.md` records update and modification policy.
- Pi writes `lastChangelogVersion` and `extensionChangelogVersions` into the deployed `settings.json` at run time. They are runtime state, not configuration, so this copy omits them and the deployed copy may differ only in those keys.
- `settings.json` loads the repository's `rlm`, `cache-status`, and `beads-reminder` extensions from the deployed copy at `~/.local/share/pi-extensions/pi-config-v1`, so `packages/` deploys with this directory.

Do not edit the deployed files directly. Change this repository, review the diff, run the checks, then apply the mise deployment and reload Pi.

## Machine prerequisites and unmanaged state

This configuration assumes the following exist on the machine. None of them is deployed or checked by this repository, so a fresh machine needs them set up separately.

- Hindsight extension: `settings.json` loads `~/.hindsight/coding-agents/dist/pi.js`, installed by the Hindsight coding-agent setup. It is not pinned or listed in `third-party.json`.
- `uv` on `PATH`: the `rlm` extension starts its Python sidecar with `uv run`.
- `basic-memory` MCP server listening at `http://127.0.0.1:8000/mcp` (see `mcp.json`).
- Hand-maintained files in `~/.pi/agent/`, not managed here:
  - `advisor.json` (pi-advisor-flow), `web-search.json` (pi-web-access), and `zentui.json` (pi-zentui);
  - `extensions/litellm-only.ts`, `extensions/litellm-bedrock-compat.ts`, `extensions/herdr-agent-state.ts`, `extensions/worktrunk.ts`, and `extensions/pi-permission-system/`, which Pi auto-loads into every session and subagent.
- `~/.pi/agent/npm/node_modules/pi-vigilant/pi-vigilant.json`: pi-vigilant reads its settings from inside the installed package, so a reinstall or version bump can reset them. The local change from its defaults is `"prematureStopDetection": false`; reapply it after updating pi-vigilant.
- Runtime state Pi owns, never committed: `auth.json` (LiteLLM key), `mcp-auth.json`, `trust.json`, `models-store.json`, and sessions.
