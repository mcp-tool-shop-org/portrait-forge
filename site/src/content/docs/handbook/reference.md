---
title: CLI, Exit Codes & Environment Reference
description: Complete command, exit-code, script, and environment variable reference for portrait-forge.
sidebar:
  order: 3
---

## CLI Commands (`portrait-forge`)

| Command | Arguments | Description |
| --- | --- | --- |
| `ensure` | `--entity <json\|-> --backend local\|cloud\|file [--registry <dir>] [--n <n>] [--out <dir>] [--wait-ms <n>]` | Ensures a canonical portrait exists for the entity; no-op when `descriptionHash` matches an accepted manifest. |
| `variant` | `--entity <json\|-> --kind <kind> [--backend ...] [--registry <dir>] [--out <dir>] [--wait-ms <n>]` | Generates a state variant edited strictly from `canonical.png` (`workflows/qwen-edit.variant.json`) and verifies identity sameness. |
| `check` | `--backend local\|cloud\|file [--out <dir>]` | Verifies backend reachability, pinned workflow integrity, and local gate prerequisites. |
| `cast` | `--file <json-array> [--backend ...] [--registry <dir>]` | Runs `ensure` sequentially across an array of entity descriptions. |
| `accept` | `--entity <json\|-> --candidates <dir> [--registry <dir>]` | Runs style + dual-lens consensus gating over pre-rendered candidate PNGs and writes the winning portrait (or `silhouette.png`) into `--registry`. |

`--entity` accepts a `.json` file path, an inline JSON object starting with `{`, or `-` for standard input.

## Deterministic Exit Codes

| Code | Meaning | Operator Action |
| --- | --- | --- |
| `0` | Success | Canonical portrait or variant accepted (or already current in registry). |
| `1` | Usage Error | Check CLI flags and `--entity` JSON syntax. |
| `2` | Configuration / Missing Canonical | Missing required workflow/LoRA file, or `variant` called before `canonical.png` exists. |
| `3` | Backend Unreachable | Verify `COMFY_LOCAL_URL` (`127.0.0.1:8188`), `COMFY_CLOUD_API_KEY`, or `--out` file-drop timeout. |
| `4` | Gate Rejected | No candidate cleared style + dual-lens consensus (`silhouette.png` written, or variant rejected); inspect entity contract atoms. |
| `5` | Lens Failure | Check `OLLAMA_HOST` daemon availability and Python `SigLIP2` environment. |

## Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `COMFY_LOCAL_URL` | `http://127.0.0.1:8188` | HTTP endpoint for `--backend local`. |
| `COMFY_CLOUD_API_KEY` | *(unset)* | Authentication key for `--backend cloud` (never written to disk or manifests). |
| `OLLAMA_HOST` | `http://127.0.0.1:11434` | Local Ollama endpoint serving the batched vision verification lens. |
| `PCRAFT` | `pcraft` | Executable path used by `scripts/from-contracts.mjs` to synthesize `prompt-craft` contracts. |
