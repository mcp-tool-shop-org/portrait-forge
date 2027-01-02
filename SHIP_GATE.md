# Ship Gate

> No repo is "done" until every applicable line is checked.
> Copy this into your repo root. Check items off per-release.

**Tags:** `[all]` `[cli]` — Private-npm (`"private": true`, `v0.1.0`) TypeScript ESM CLI and library consumed by sibling RPG repositories.

---

## A. Security Baseline

- [x] `[all]` SECURITY.md exists (report email, supported versions, response timeline) (2027-01-02)
- [x] `[all]` README includes threat model paragraph (`Security & Data Scope`: local registry/graph files, opt-in backends, zero telemetry) (2027-01-02)
- [x] `[all]` No secrets, tokens, or credentials in source or diagnostics output (`identity-scan.py` RESULT CLEAN; `COMFY_CLOUD_API_KEY` never logged or written to manifests) (2027-01-02)
- [x] `[all]` No telemetry by default — zero telemetry in CLI or library (2027-01-02)

### Default safety posture

- [x] `[cli|mcp|desktop]` Paid/network backends (`--backend cloud`) are explicit opt-in flags; failed gate rounds write `silhouette.png` (`exit 4`) rather than shipping unverified portraits (2027-01-02)
- [x] `[cli|mcp|desktop]` File operations constrained to caller-specified `--registry`, `--out`, and `--candidates` directories (2027-01-02)
- [ ] `[mcp]` SKIP: TypeScript CLI and library (`portrait-forge`), not an MCP server
- [ ] `[mcp]` SKIP: not an MCP server

## B. Error Handling

- [x] `[all]` Errors emit structured `error: <message>` + actionable `hint: <next step>` diagnostics via typed domain errors (`BackendUnreachableError`, `LensFailureError`) (2027-01-02)
- [x] `[cli]` Exit codes: `0` ok · `1` usage · `2` config/missing canonical · `3` backend unreachable · `4` gate rejected · `5` lens failure (2027-01-02)
- [x] `[cli]` Clean stderr messages without raw unhandled stack dumps on operational failures (2027-01-02)
- [ ] `[mcp]` SKIP: not an MCP server
- [ ] `[mcp]` SKIP: not an MCP server
- [ ] `[desktop]` SKIP: not a desktop GUI application
- [ ] `[vscode]` SKIP: not a VS Code extension

## C. Operator Docs

- [x] `[all]` README is current: Director hold status, dual-lens gate architecture, 3 backends, `prompt-craft` contract bridge, registry manifest schema, CLI exit codes, and Node `>=20` support (2027-01-02)
- [x] `[all]` CHANGELOG.md (Keep a Changelog format) (2027-01-02)
- [x] `[all]` LICENSE file present (MIT) and repo states on-hold / private-package status plainly (2027-01-02)
- [x] `[cli]` `--help` and usage output accurate across all 5 verbs (`ensure`, `variant`, `check`, `cast`, `accept`) (2027-01-02)
- [x] `[cli|mcp|desktop]` Diagnostic output redacts credentials (`COMFY_CLOUD_API_KEY` never printed) (2027-01-02)
- [ ] `[mcp]` SKIP: not an MCP server
- [x] `[complex]` Starlight 4-page handbook (`index`, `getting-started`, `contracts-and-gate`, `reference`) scaffolded under `site/src/content/docs/handbook/` (2027-01-02)

## D. Shipping Hygiene

- [x] `[all]` `verify` script exists (`npm run verify` runs `tsc --noEmit` + `vitest run` in zero-GPU/zero-network fake mode) (2027-01-02)
- [ ] `[all]` SKIP: pre-release `v0.1.0` private workspace tool (`"private": true`), intentionally untagged and unpublished on npm
- [x] `[all]` Dependency scanning runs in CI (`npm audit --audit-level=high`, CodeQL, OpenSSF Scorecard) (2027-01-02)
- [x] `[all]` No known high/critical vulnerabilities in dependency tree, and Dependabot alerts are enabled (2027-01-02)
- [x] `[all]` Automated dependency **update** mechanism exists (Dependabot security alerts enabled) (2027-01-02)
- [ ] `[npm]` SKIP: `"private": true` in `package.json` — intentionally not published to npm
- [ ] `[npm]` SKIP: private package consumed locally by sibling repos
- [x] `[npm]` `engines.node` set (`"node": ">=20"` in `package.json`) (2027-01-02)
- [x] `[npm]` Lockfile committed (`package-lock.json` committed and checked via `npm ci`) (2027-01-02)
- [ ] `[vsix]` SKIP: not a VS Code extension
- [ ] `[desktop]` SKIP: not a desktop installer

## E. Identity (soft gate — does not block ship)

- [x] `[all]` Logo in README header (`brand/main/logos/portrait-forge/readme.png`) (2027-01-02)
- [ ] `[all]` Translations (polyglot-mcp, 8 languages — queued for Wave 2 Colab fleet batch)
- [x] `[org]` Landing page (@mcptoolshop/site-theme + 4-page Starlight handbook) (2027-01-02)
- [x] `[all]` GitHub repo metadata: description, homepage, topics (2027-01-02)
