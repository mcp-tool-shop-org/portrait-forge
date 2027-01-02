import type { SiteConfig } from '@mcptoolshop/site-theme';

export const config: SiteConfig = {
  title: 'portrait-forge',
  description: 'Consistent character portraits from typed contracts: pinned ComfyUI graphs, dual-lens vision consensus gating, and content-addressed identity registries.',
  logoBadge: 'PF',
  brandName: 'portrait-forge',
  repoUrl: 'https://github.com/mcp-tool-shop-org/portrait-forge',
  handbookUrl: 'handbook/',
  footerText: 'MIT Licensed — built by <a href="https://mcp-tool-shop.github.io/" style="color:var(--color-muted);text-decoration:underline">MCP Tool Shop</a>',

  hero: {
    badge: 'TypeScript ESM · Pinned ComfyUI Graphs · SigLIP2 + Ollama Dual-Lens Gate',
    headline: 'No wrong face',
    headlineAccent: 'ever enters the registry.',
    description: 'Generate identity-consistent RPG portraits and variants from typed prompt-craft contracts across local ComfyUI, Comfy Cloud, or file-drop workflows — gated by two independent vision model families before sealing canonical.png.',
    primaryCta: { href: '#usage', label: 'Explore CLI' },
    secondaryCta: { href: 'handbook/', label: 'Read the Handbook' },
    previews: [
      { label: 'Ensure', code: 'portrait-forge ensure --entity entity.json --backend local --registry ./registry' },
      { label: 'Variant', code: 'portrait-forge variant --entity entity.json --kind wounded --backend local' },
      { label: 'Accept', code: 'portrait-forge accept --entity entity.json --candidates _cloud/priest/' },
    ],
  },

  sections: [
    {
      kind: 'features',
      id: 'features',
      title: 'Design Laws Built Into Code',
      subtitle: 'Engineered around provenance pinning, independent multi-family verification, and deterministic fallback silhouettes.',
      features: [
        {
          title: 'Dual-Lens Atomic Consensus Gate',
          desc: 'Converts prompt-craft must_have and must_not atoms into balanced yes/no questions. Both SigLIP2 and a batched local Ollama vision lens (1 call per candidate via askMany) must agree alongside a 0.55 house-style LoRA plate threshold.',
        },
        {
          title: 'SHA-256 Pinned Workflow Provenance',
          desc: 'Every manifest stamps the unfilled ComfyUI workflow SHA-256, house LoRA digest and strength (0.85), base model, backend, seed, and per-question verdicts so every accepted face is audit-reconstructible.',
        },
        {
          title: 'Content-Addressed Identity & Variants',
          desc: 'Registry lookups key off descriptionHash — unchanged characters resolve as instant no-op reads, while variants (wounded, hooded, older) edit strictly from canonical.png and pass dual-lens sameness checks.',
        },
        {
          title: 'Three Pluggable Render Backends',
          desc: 'Switch seamlessly among local ComfyUI (127.0.0.1:8188), Comfy Cloud HTTP, or zero-key file-drop graphs (emit-graphs.mjs + portrait-forge accept) for OAuth MCP cloud batching.',
        },
      ],
    },
    {
      kind: 'code-cards',
      id: 'usage',
      title: 'Usage',
      cards: [
        {
          title: 'Install & run zero-GPU verification',
          code: 'npm ci\nnpm run verify\nnpm run build',
        },
        {
          title: 'Emit cloud graphs & gate returned PNGs',
          code: 'node scripts/emit-graphs.mjs --cast casts/starter-fantasy.json --out _cloud/batch\nnode dist/cli.js accept --entity priest.json --candidates _cloud/batch/priest --registry ./registry',
        },
        {
          title: 'Ensure canonical portrait & create variant',
          code: 'node dist/cli.js ensure --entity priest.json --backend local --registry ./registry\nnode dist/cli.js variant --entity priest.json --kind wounded --backend local --registry ./registry',
        },
      ],
    },
  ],
};
