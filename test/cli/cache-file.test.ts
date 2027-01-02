import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { composeRealDeps, main } from '../../src/cli.js';
import { registryPaths, writeManifest, writeCanonical } from '../../src/registry/registry.js';

it('uses the real file backend to request a new render for failed or stale portraits', async () => {
  const root = await mkdtemp(join(tmpdir(), 'portrait-cache-'));
  try {
    const lora = join(root, 'style.fixture');
    vi.stubEnv('PORTRAIT_FORGE_LORA_PATH', lora);
    await writeFile(lora, 'initial style');
    const entity = { packId: 'cast', id: 'hero', kind: 'npc' as const, name: 'Hero', tags: [] };
    const paths = registryPaths(root, entity.packId, entity.id);
    const real = await composeRealDeps();
    const { deps } = await real.buildEnsureDeps(join(real.workflowDir, 'qwen-sfhd.portrait.json'));
    const manifest = {
      descriptionHash: deps.descriptionHash(entity),
      status: 'accepted' as const,
      workflowSha256: deps.pin.sha256,
      loras: deps.pin.pinnedConstants().loras,
      workflowId: 'qwen-sfhd.portrait',
      model: deps.pin.pinnedConstants().models[0],
      prompt: 'hero',
      seed: '1',
      backend: 'file',
      identity: {},
    };
    await writeCanonical(paths, Buffer.from('fixture'));
    await writeManifest(paths, manifest);
    const run = async (label: string, expectedExit: number) => {
      const out = join(root, label);
      // A zero wait emits the request and immediately reports the absent renderer.
      const code = await main([
        'ensure',
        '--entity',
        JSON.stringify(entity),
        '--registry',
        root,
        '--backend',
        'file',
        '--wait-ms',
        '0',
        '--out',
        out,
        '--n',
        '1',
      ]);
      expect(code).toBe(expectedExit);
      const requests = (await readdir(out)).filter((name) => name.endsWith('.request.json'));
      expect(requests).toHaveLength(expectedExit === 0 ? 0 : 1);
    };
    await run('hit', 0);
    await writeManifest(paths, { ...manifest, status: 'silhouette' });
    await run('failed', 3);
    await writeManifest(paths, { ...manifest, workflowSha256: 'old-pin' });
    await run('updated-workflow', 3);
    await writeManifest(paths, manifest);
    await writeFile(lora, 'updated style');
    await run('updated-lora', 3);
  } finally {
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  }
});
