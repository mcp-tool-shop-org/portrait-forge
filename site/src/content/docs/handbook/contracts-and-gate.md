---
title: Contracts, Dual-Lens Gate & Registry
description: How prompt-craft contracts compile into atomic balanced questions, batched vision calls, and provenance manifests.
sidebar:
  order: 2
---

## Typed `prompt-craft` Contracts Over Freehand Prose

Rather than hand-writing ad-hoc paragraphs, `scripts/from-contracts.mjs` compiles faction and character contracts via `pcraft synth --json` (`PCRAFT` executable) into structured `EntityDescription` payloads:

- **`must_have` atoms** (sex, species, age band, signature garment, prop) assemble in contract order after the house style token (`STYLE_TOKEN = 'sfhd style'`) and map to required `expected: "yes"` gate questions.
- **`must_not` atoms** populate negative conditioning alongside frozen technical negatives and map to `expected: "no"` gate questions.
- **Balanced Polarity:** Every generated question set contains positively phrased atomic yes/no questions (never negative wording inside the question string itself) with at least two `expected: "no"` foils so a rubber-stamp `"yes"` model cannot pass.

## Batched Dual-Lens Consensus (`judge` & `styleGate`)

1. **House Style Gate (`src/gate/accept.ts`):** Compares each candidate against reference plates (`references/sfhd/*.png`) from the house LoRA's training distribution, rejecting candidates below `STYLE_GATE_THRESHOLD = 0.55`.
2. **SigLIP2 Lens (`createSiglipLens`):** Evaluates fast local visual-text alignment per atomic question.
3. **Batched Ollama Vision Lens (`createOllamaLens` with `Lens.askMany`):** Sends **one single multi-question call per candidate image** (`3` calls per entity round instead of `42+`), disabling chain-of-thought token burn and capping output length.
4. **Consensus & Retry Rule:** Every required question must match its expected polarity on **both** lenses. Round 1 renders `3` candidates (`seed..seed+2`). If none clears both gates, Round 2 drops palette constraints and widens framing for one retry before writing `silhouette.png` (`exit 4`).

## Provenance Manifest Schema

`<registryRoot>/<packId>/<entityId>/manifest.json` records complete replay metadata:

- `descriptionHash`: Content SHA-256 of image-affecting contract/slot inputs (unchanged hashes short-circuit immediately).
- `workflowId` & `workflowSha256`: SHA-256 computed over the **unfilled** `workflows/*.json` template before slot substitution.
- `loras`: Pinned local LoRA identifier, lazy-verified file SHA-256, and strength (`STYLE_STRENGTH = 0.85`).
- `accepted`: Per-question consensus answers and measured `styleScore`.
- `identity`: Dual-lens similarity scores for each accepted variant under `variants/<kind>.png`.
