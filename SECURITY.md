# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 0.1.x   | Yes       |

## Reporting a Vulnerability

Please report security vulnerabilities privately using GitHub's private vulnerability reporting:

**https://github.com/mcp-tool-shop-org/portrait-forge/security/advisories/new**

Please do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.

### Response Timeline

| Action | Target |
|--------|--------|
| Acknowledge report | 48 hours |
| Fix / disclosure target | 90 days |

## Scope & Dependency Scanning

- `portrait-forge` operates on local entity descriptions, pinned ComfyUI workflow graphs, local vision lenses, and a local filesystem portrait registry; no telemetry is collected.
- Production and development dependencies are audited in CI via `npm audit --audit-level=high`.
