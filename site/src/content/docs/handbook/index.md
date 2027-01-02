---
title: Welcome to portrait-forge
description: Overview of portrait-forge, its five design laws, and current architectural hold status.
sidebar:
  order: 0
---

> **Project Status (Director Ruling 2026-09-02):** `portrait-forge` (`v0.1.0`) is currently held between drivers while shifting from static cast-sheet files to runtime-derived per-entity contracts. All core subsystems — `prompt-craft` contract bridge, pinned workflows, three backends, batched dual-lens gate, and content-addressed registry — remain verified and tested in CI.

## What `portrait-forge` Solves

Generative RPGs need character portraits that satisfy two requirements ordinary text-to-image wrappers violate:

1. **Semantic Fidelity ("No Wrong Face Ships"):** If a character contract specifies an elderly bearded alchemist with spectacles and forbids armour, shipping a clean-shaven knight breaks narrative trust. `portrait-forge` enforces atomic yes/no verification across two independent vision model families (`SigLIP2` + local `Ollama` VLM) and falls back to an honest `silhouette.png` (`exit 4`) rather than accepting an unverified render.
2. **Cross-Session & Variant Identity:** Characters evolve (`wounded`, `hooded`, `aged`) without changing who they are. `portrait-forge` indexes portraits by `descriptionHash` and derives every variant strictly from `canonical.png` (`workflows/qwen-edit.variant.json`), requiring dual-lens identity-sameness agreement before writing `variants/<kind>.png`.

## Architectural Seams (`DECOMPOSE_BY_SECRETS`)

`src/ensure.ts` orchestrates the candidate loop strictly through injected `EnsureDeps` and `Backend` interfaces (`src/cli.ts` acts as the sole composition root), allowing the entire `vitest` suite to verify retry, re-slotting, variant gating, and silhouette fallback deterministically with zero GPU or network calls.
