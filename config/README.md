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
