# Third-party Pi resources

`pi-extensions` is the source of truth for personal Pi configuration and first-party resources. This file records external packages used by the checked-in configuration.

## Pinning policy

- Pin npm packages to exact versions.
- Pin Git packages to exact commit hashes.
- Do not run `pi install` against the live personal settings during ordinary development; it can rewrite the mise-managed settings file.
- Update a dependency by changing `config/settings.json`, updating `config/third-party.json`, and running the configuration checks.

## EGM

The EGM package is Apache-2.0 licensed and pinned to commit `b7d9e2706fb96314a0a3123684f53cedd97e7d79` from `google/elephant-goldfish-model`.

The upstream `egm-brainstorm` resource is excluded from the package's Pi loadout. The local `skills/egm-brainstorm/SKILL.md` is the personal replacement. The other EGM workflow skills remain upstream-owned and are exposed through explicit resource paths in `config/settings.json`.

The pinned revision was fetched on 2026-11-09. Refresh it deliberately and verify the complete EGM workflow after changing it.

## EGM-derived files

These files are derived from `google/elephant-goldfish-model` at commit `b7d9e2706fb96314a0a3123684f53cedd97e7d79`, Copyright 2026 Google LLC, licensed under the Apache License 2.0 (`LICENSES/EGM-APACHE-2.0.txt`). They were modified as listed. `config/check-config.mjs` requires every `agents/egm-*.md` file and the local brainstorm skill to appear here.

| Local file | Upstream file | Changes |
|---|---|---|
| `agents/egm-codebase-details.md` | `agents/codebase_details.md` | Frontmatter replaced for Pi Open Agents (name, model, thinking, read-only tools, depth limits); prompt body unchanged. |
| `agents/egm-comprehension.md` | `agents/comprehension.md` | Frontmatter replaced for Pi Open Agents (name, model, thinking, read-only tools, depth limits); prompt body unchanged. |
| `agents/egm-design.md` | `agents/design_critic.md` | Frontmatter replaced for Pi Open Agents (name, model, thinking, read-only tools, depth limits); prompt body unchanged. |
| `agents/egm-implementation-readiness.md` | `agents/implementation_readiness.md` | Frontmatter replaced for Pi Open Agents (name, model, thinking, read-only tools, depth limits); prompt body unchanged. |
| `agents/egm-inventive-catalyst.md` | `agents/inventive_catalyst.md` | Frontmatter replaced for Pi Open Agents (name, model, thinking, read-only tools, depth limits); prompt body unchanged. |
| `agents/egm-structural.md` | `agents/structural.md` | Frontmatter replaced for Pi Open Agents (name, model, thinking, read-only tools, depth limits); prompt body unchanged. |
| `agents/egm-style.md` | `agents/style.md` | Frontmatter replaced for Pi Open Agents (name, model, thinking, read-only tools, depth limits); prompt body unchanged. |
| `agents/egm-synthesizer.md` | `agents/synthesizer.md` | Frontmatter replaced for Pi Open Agents (name, model, thinking, tools, allowed reviewer roles, depth limits); prompt body unchanged. |
| `agents/egm-zoom-out.md` | `agents/zoom_out.md` | Frontmatter replaced for Pi Open Agents (name, model, thinking, read-only tools, depth limits); prompt body unchanged. |
| `skills/egm-brainstorm/SKILL.md` | `skills/egm-brainstorm/SKILL.md` | Rewritten as the collaborative brainstorm flow (fragment-first scaffold, provenance labels, one question per turn, readiness gate) and adapted to Pi skills and roles. |

## Local modifications

Local first-party changes belong in this repository under `packages/`, `skills/`, or `agents/`. Do not patch an installed third-party checkout. If a modification becomes broad enough that an overlay is no longer clear, create a documented fork or vendor decision before copying upstream source.
