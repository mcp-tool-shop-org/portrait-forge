<p align="center">
  <img src="https://raw.githubusercontent.com/mcp-tool-shop-org/brand/main/logos/portrait-forge/readme.png" alt="portrait-forge" width="400">
</p>

<p align="center">
  <a href="https://github.com/mcp-tool-shop-org/portrait-forge/actions/workflows/ci.yml"><img src="https://github.com/mcp-tool-shop-org/portrait-forge/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License"></a>
  <a href="https://mcp-tool-shop-org.github.io/portrait-forge/"><img src="https://img.shields.io/badge/Landing_Page-live-blue" alt="Landing Page"></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/mcp-tool-shop-org/portrait-forge"><img src="https://api.scorecard.dev/projects/github.com/mcp-tool-shop-org/portrait-forge/badge" alt="OpenSSF Scorecard"></a>
  <a href="https://www.bestpractices.dev/projects/17841"><img src="https://www.bestpractices.dev/projects/17841/badge" alt="OpenSSF Best Practices"></a>
</p>

> **On hold (Director ruling 2026-09-02).** The cast-sheet workflow this repo was first driven with implies a fixed roster; the game needs portraits made on demand so every character stays unique. The tool stays intact as built (contract bridge, batched dual-lens gate, three backends, content-addressed registry); its next driver will take runtime-derived contracts per entity rather than static cast files.

Consistent character portraits from structured contracts: one pinned ComfyUI workflow (`local`, `cloud`, or `file`-drop hand-off), a house-style LoRA, a dual-lens atomic yes/no vision gate, and a content-addressed per-entity registry (`v0.1.0`, private workspace package consumed by sibling RPG runtimes).

---

## Why a gate, not a model

A diffusion model asked for *"an old village priest in a hooded brown wool cassock"* occasionally draws the hood on the wrong subject, drops a required prop, or shifts age by two decades. Aesthetic scores miss semantic misses.

`portrait-forge` never trusts a single generation:

1. Renders `3` seeded candidates per round (`seed`, `seed+1`, `seed+2`) from a SHA-256-pinned ComfyUI API graph (`workflows/qwen-sfhd.portrait.json`).
2. Builds balanced, positively phrased atomic yes/no questions directly from the entity's typed `prompt-craft` contract (`must_have` -> expected `yes`; `must_not` -> expected `no`).
3. Evaluates every candidate through **two independent vision model families** — **SigLIP2** (`scripts/siglip_lens.py`) and a **batched local Ollama vision lens** (`Lens.askMany`, `1` call per candidate with thinking disabled) — plus a reference-plate house-style threshold (`STYLE_GATE_THRESHOLD = 0.55`).
4. Writes `canonical.png` only when **both** lenses agree on every required question. If round one fails, retries once with a widened/re-slotted prompt; if round two also fails, writes `silhouette.png` and exits `4` (`"no wrong face ever ships"`).

## Three Backends

| Backend | Operation | Configuration |
|---|---|---|
| `local` | Submits pinned graphs to local ComfyUI (`http://127.0.0.1:8188`) and polls outputs. | `COMFY_LOCAL_URL` |
| `cloud` | Submits the same pinned graphs to Comfy Cloud HTTP API. | `COMFY_CLOUD_API_KEY` |
| `file` | Emits `<outDir>/<prefix>.graph.json` and waits for `<outDir>/<prefix>.png` (zero API keys in process; pairs cleanly with OAuth Comfy Cloud MCP batch submission). | `--out <dir>`, `--wait-ms <n>` |

Batch graph emission for offline or MCP-driven cloud runs:

```bash
node scripts/emit-graphs.mjs \
  --cast casts/starter-fantasy.json \
  --out _cloud/starter-fantasy \
  --lora-name SaintEloi__sfhd-style-v1-lora__sfhd_style_v1_1250.safetensors
```

Compile roster contracts from `prompt-craft` (`PCRAFT` points to the `pcraft` CLI):

```bash
node scripts/from-contracts.mjs \
  --roster casts/starter-fantasy.roster.json \
  --contracts-dir ../claude-rpg/dogfood/portraits/contracts \
  --out casts/starter-fantasy.json
```

## Content-Addressed Registry

```text
<registryRoot>/<packId>/<entityId>/canonical.png
<registryRoot>/<packId>/<entityId>/variants/<kind>.png
<registryRoot>/<packId>/<entityId>/manifest.json
<registryRoot>/<packId>/<entityId>/silhouette.png   (written only when gate rejects all rounds)
```

Every `manifest.json` records `descriptionHash`, `workflowId`, `workflowSha256` (over the unfilled graph), `loras` (`name`, `sha256`, `strength`), `backend`, `model`, `seed`, per-question consensus verdicts, `styleScore`, variant identity similarity scores, and `status` (`accepted | silhouette`). Unchanged `descriptionHash` values resolve as instant O(1) registry reads without re-rendering.

## CLI Usage

```bash
portrait-forge ensure  --entity <json|-> --backend local|cloud|file [--registry <dir>] [--n <n>] [--out <dir>] [--wait-ms <n>]
portrait-forge variant --entity <json|-> --kind <kind> [--backend local|cloud|file] [--registry <dir>] [--out <dir>] [--wait-ms <n>]
portrait-forge check   --backend local|cloud|file [--out <dir>]
portrait-forge cast    --file <json-array-path> [--backend local|cloud|file] [--registry <dir>]
portrait-forge accept  --entity <json|-> --candidates <dir> [--registry <dir>]
```

**Exit codes:** `0` ok · `1` usage error · `2` config / missing canonical portrait · `3` backend unreachable · `4` gate rejected (silhouette written or variant refused) · `5` vision lens failure.

## Security & Data Scope

- **Data touched:** Entity/cast JSON inputs, pinned workflow templates (`workflows/*.json`), candidate PNG directories, and `<registryRoot>/` portrait/manifest files.
- **Data NOT touched:** Zero telemetry, zero analytics, and zero cloud egress when using `--backend local` or `--backend file`. (`--backend cloud` connects only when explicitly chosen with `COMFY_CLOUD_API_KEY`; vision gating uses local `OLLAMA_HOST` and local SigLIP2.)
- **Secrets hygiene:** `COMFY_CLOUD_API_KEY` reads strictly from process environment and never enters `manifest.json` or logs.

See [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Development & Verification

```bash
npm ci
npm run verify   # TypeScript typecheck + Vitest suite against deterministic fakes (zero GPU, zero network)
```

## License

MIT — see [LICENSE](LICENSE).

---

<p align="center">
  Built by <a href="https://mcp-tool-shop.github.io/">MCP Tool Shop</a>
</p>
