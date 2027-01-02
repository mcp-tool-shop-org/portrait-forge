# Contributing to portrait-forge

Thank you for your interest in contributing to `portrait-forge`.

## Development Setup

Requires **Node.js 20+** and npm.

```bash
git clone https://github.com/mcp-tool-shop-org/portrait-forge.git
cd portrait-forge
npm ci
npm run verify   # runs TypeScript typecheck + Vitest suite (zero GPU, zero network)
npm run build    # compiles src/ to dist/
```

All automated tests run against deterministic fakes and offline fixtures — no ComfyUI server, Ollama daemon, Python SigLIP environment, or cloud API key is required to run `npm run verify`.

## Coding Conventions

Run `npm run format:check` to check formatting or `npm run format` to apply it.
After `npm ci`, opt into staged file checks with `git config --local core.hooksPath .githooks`.

- **TypeScript (`strict: true`) & ESM**: All modules use `.js` import specifiers per `NodeNext` module resolution.
- **No runtime dependencies**: Keep `package.json` free of external runtime `dependencies` unless explicitly justified.
- **Frozen wording & design laws**: Prompt slot order (`src/prompt/slots.ts`), positive-only atomic gate questions (`src/gate/questions.ts`), and dual-lens acceptance without aesthetic scoring (`src/gate/accept.ts`) follow the contracts documented in `BUILD_SPEC.md` and `README.md`.
- **Atlas boundaries**: Run `npx --yes @dogfood-lab/atlas@1.28.0 check` if you add or reorganize directories.

## Pull Request Checklist

- [ ] `npm run verify` passes locally (`npm run typecheck && npm test`)
- [ ] `npm run build` succeeds cleanly
- [ ] `npm audit --audit-level=high` reports 0 high/critical vulnerabilities
- [ ] New behavior or bug fixes include targeted unit or property-based tests under `test/`
- [ ] No local home paths, API keys, or live GPU/cloud calls in automated tests

## Reporting Bugs & Security Issues

- For general bugs, open an issue on GitHub with steps to reproduce and the exact error/hint output.
- For security vulnerabilities, **do not open a public issue** — follow [SECURITY.md](SECURITY.md) and report via GitHub Private Vulnerability Reporting.
