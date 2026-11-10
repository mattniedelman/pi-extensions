# Pi configuration source

This directory contains durable, credential-free Pi configuration. It is deployed into `~/.pi/agent` by the mise dotfiles repository.

- `AGENTS.md` is the global Pi agent instruction file, deployed to `~/.pi/agent/AGENTS.md`.
- `settings.json` is the effective personal Pi settings baseline, including exact third-party package pins and the EGM overlay.
- `mcp.json` contains server declarations and tool exposure policy only. OAuth state and credentials remain in `~/.pi/agent/mcp-auth.json`.
- `third-party.json` is the machine-readable dependency inventory.
- `litellm.json` is the durable, non-secret LiteLLM gateway configuration. The local environment extension loads its gateway root before the provider starts; credentials remain in Pi runtime state.
- `third-party.md` records update and modification policy.

Do not edit the deployed files directly. Change this repository, review the diff, run the checks, then apply the mise deployment and reload Pi.
