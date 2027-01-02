---
title: Getting Started
description: Build portrait-forge, verify with zero-GPU tests, and run local, cloud, or file-drop portrait workflows.
sidebar:
  order: 1
---

## Requirements

- **Node.js:** `20.0.0` or newer
- **Render backend (choose one for live runs):**
  - `local`: Local ComfyUI server (`COMFY_LOCAL_URL`, defaults to `http://127.0.0.1:8188`)
  - `cloud`: Comfy Cloud API (`COMFY_CLOUD_API_KEY`)
  - `file`: Zero-key file-drop directory (`--out <dir>`), ideal for OAuth Comfy Cloud MCP batch execution
- **Vision gate lenses (for live `ensure` / `variant` / `accept`):**
  - Local Python + `SigLIP2` (`scripts/siglip_lens.py`)
  - Local Ollama daemon (`OLLAMA_HOST`, defaults to `http://127.0.0.1:11434`)

## Install & Verify

```bash
git clone https://github.com/mcp-tool-shop-org/portrait-forge.git
cd portrait-forge
npm ci
npm run verify
npm run build
```

`npm run verify` runs `tsc --noEmit` and the `vitest` test suite completely offline against injected fakes.

## Three Ways to Run

### 1. Local ComfyUI (`--backend local`)

```bash
node dist/cli.js check --backend local
node dist/cli.js ensure --entity entity.json --backend local --registry ./registry
```

### 2. Zero-Key File-Drop / Cloud MCP Batch (`emit-graphs.mjs` + `accept`)
Emit pinned ComfyUI API graphs for an entire cast without exposing API keys:

```bash
node scripts/emit-graphs.mjs \
  --cast casts/starter-fantasy.json \
  --out _cloud/starter-fantasy \
  --lora-name SaintEloi__sfhd-style-v1-lora__sfhd_style_v1_1250.safetensors
```

After rendering candidates into `_cloud/starter-fantasy/<entityId>/`, run the dual-lens gate and seal the registry:

```bash
node dist/cli.js accept \
  --entity entity.json \
  --candidates _cloud/starter-fantasy/priest \
  --registry ./registry
```

### 3. Generating Variants From Canonical Portraits
Once `canonical.png` exists for an entity, generate state variants (`wounded`, `hooded`, `older`):

```bash
node dist/cli.js variant \
  --entity entity.json \
  --kind wounded \
  --backend local \
  --registry ./registry
```
