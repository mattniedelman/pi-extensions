# pi-extensions

Extensions for [pi](https://github.com/earendil-works/pi).

| Package | What it does |
|---|---|
| [cache-status](packages/cache-status/) | Status line below the editor with prompt-cache hit rate, token counts, and cost. Turns red when a Claude model stops caching. |
| [beads-reminder](packages/beads-reminder/) | In repos that use bd, keeps the `beads-workflow` start ritual and capture gate in the system prompt every turn. |
| [rlm](packages/rlm/) | Direct session-scoped Jupyter CPython workspace with retained live objects and cell-owned Pi tool calls. |

## Install and remove

The packages deploy with the Pi configuration: `config/settings.json` loads
`packages/rlm`, `packages/cache-status`, and `packages/beads-reminder` by explicit path
from the deployed copy at `~/.local/share/pi-extensions/pi-config-v1`, and
`config/check-config.mjs` rejects any other extension path. See
[config/README.md](config/README.md) for deployment and the
[RLM runtime and installation guide](packages/rlm/README.md) for runtime requirements,
session-only state semantics, verification, and removal. To stop loading a package,
remove its path from that `extensions` list. Removal does not erase kernel state.

## Support

The v1 kernel support target is Linux with pi 1.1.0, using its `model-only`,
`ctx.tools`, `ctx.executeTool`, and session lifecycle APIs. The bounded suite was
run on Linux x86_64 with Node 26.11.1, CPython 3.13.16, and uv 0.12.23. The
sidecar locks ipykernel 6.30.1, jupyter-client 8.6.3, and pyzmq 27.2.0. The
package declares Node >=22 and the sidecar requires Python >=3.13,<3.14; these
constraints are not proof of every version or platform. Earlier/later pi
releases and other platforms are not claimed tested. Host-provided pi packages,
`pi-tui`, and `typebox` are unbundled `"*"` peers per pi's package contract; that
peer range is not an API compatibility guarantee.

Read the [kernel operational contract](packages/rlm/README.md) before use:
bootstrap begins at session start, live Python state is not restored after process
or session replacement, and direct Python code has the user's ordinary host access.

## Test

From the repository root, with `pi`, Node, Python and `uv` on `PATH`:

```bash
timeout 180s python3 packages/rlm/isolated-check.py --timeout 120 -- npm test
timeout 60s python3 packages/rlm/isolated-check.py --timeout 45 -- python3 -B packages/rlm/package-check.py
timeout 20s python3 -B packages/rlm/package_check_tests.py
```

The Linux isolation runner owns private agent configuration, working directory,
sessions, state, venvs, and bounded descendant cleanup; it does not load the
personal installation or credentials. It reuses the uv dependency cache, so a
cold cache can still require dependency downloads. No paid model test runs by
default. The structural check verifies tracked/packed runtime and lock files,
local documentation links, discovery metadata, host peers and file exclusions.
Registration accepts only the seven expected executable argv in order, joined by
`&&`, with spaces or tabs between literal words. Quotes, comments, conditionals,
redirection and other shell syntax fail closed; this is not a general shell parser.
Intentional test-chain changes must update the checker contract. The retained
registration regressions use private manifest copies and never execute mutated
script text; npm artifact checks use private config files and cache.
Structural checks do not prove narrative correctness or installed sidecar readiness.
Isolated installation/removal and opt-in paid lifecycle verification remain
separate gates.
