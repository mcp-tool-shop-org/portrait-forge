# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Orchestration, CLI, and docs tying together the three backends, pin, prompter, gate, and registry modules (design law b2).
- Pinned Qwen ComfyUI workflows with workflow pinning and three backends (local, file, cloud).
- Prompter, acceptance gate, and registry.
- Prompt-craft contract path: atoms are the description, one gate question per atom; from-contracts bridge, starter-fantasy roster, contract-built cast, and gate-cast runner.
- Starter-fantasy cast descriptions and `emit-graphs` for operator-submitted candidates, with integer seeds in filled graphs.
- Configurable Ollama `keep_alive` for the vision lens (`PORTRAIT_FORGE_OLLAMA_KEEP_ALIVE`).
- Per-entity cast files generated from contracts, rebuilt as contracts evolved (ghoul garment atom).
- Comfy Cloud MCP path (file backend + emit-graphs), verified live.
- MIT license (repository made public).

### Changed

- Batched the acceptance gate's vision calls into one call per candidate (`Lens.askMany`), replacing a per-question loop of 84 sequential calls per entity.
- Palette atoms treated as advisory questions, with prompt-craft's pixel check as the palette authority; cast rebuilt accordingly.
- Moved `vitest` to `4.1.11` to clear critical and vite security alerts.

### Fixed

- Pinned the `fp8_e4m3fn` base workflow; the `bf16` variant (39 GB staged) tripped the 32 GB card's VRAM ceiling and was killed by the watchdog.
- Disabled "thinking" and capped tokens at 64 for the Ollama vision lens, since the default reasoning mode produced roughly 1k tokens per yes/no answer.

### Security

- Applied lockfile-only dependency updates to resolve Dependabot alerts.

### Documentation

- Build spec v0.1.0 describing the module contract for the three builders.
- Notes on the cost of a gate run and the batched lens transport.
- Portrait generation placed on hold per Director ruling (portraits on demand per character, rather than a fixed cast).
