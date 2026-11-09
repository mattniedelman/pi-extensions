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

## Local modifications

Local first-party changes belong in this repository under `packages/`, `skills/`, or `agents/`. Do not patch an installed third-party checkout. If a modification becomes broad enough that an overlay is no longer clear, create a documented fork or vendor decision before copying upstream source.
