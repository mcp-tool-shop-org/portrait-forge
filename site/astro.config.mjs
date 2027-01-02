// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://mcp-tool-shop-org.github.io',
  base: '/portrait-forge',
  integrations: [
    starlight({
      title: 'portrait-forge',
      description: 'Contract-driven character portrait pipeline with pinned ComfyUI workflows, dual-lens vision gating, and content-addressed identity registries.',
      logo: {
        src: './src/assets/logo.png',
        alt: 'portrait-forge',
        href: '/portrait-forge/',
        replacesTitle: false,
      },
      disable404Route: true,
      components: {
        Search: './src/components/Search.astro',
        MarkdownContent: './src/components/MarkdownContent.astro',
      },
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/mcp-tool-shop-org/portrait-forge' },
      ],
      sidebar: [
        {
          label: 'Handbook',
          items: [{ autogenerate: { directory: 'handbook' } }],
        },
      ],
      customCss: ['./src/styles/starlight-custom.css'],
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
