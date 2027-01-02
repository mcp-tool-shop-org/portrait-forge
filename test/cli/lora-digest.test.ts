import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { composeRealDeps, main } from '../../src/cli.js';
import { pinnedConstants } from '../../src/workflow/pin.js';

// Leave Node's stream constructors and internal filesystem methods intact.
vi.mock(import('node:fs'), async (importOriginal) => {
  const fs = await importOriginal();
  return { ...fs, createReadStream: vi.fn(fs.createReadStream) };
});
vi.mock(import('node:fs/promises'), async (importOriginal) => {
  const fs = await importOriginal();
  return { ...fs, readFile: vi.fn(fs.readFile) };
});

let root: string;
let override: string;
let fallback: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'portrait-digest-'));
  override = join(root, 'override.bin');
  fallback = join(root, 'loras', pinnedConstants().portrait.lora);
  vi.stubEnv('COMFY_LOCAL_MODELS', root);
  vi.stubEnv('PORTRAIT_FORGE_LORA_PATH', override);
  await mkdir(join(root, 'loras'));
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  await rm(root, { recursive: true, force: true });
});

it('never opens either weight path for a variant', async () => {
  const real = await composeRealDeps();
  const { deps } = await real.buildEnsureDeps(join(real.workflowDir, 'qwen-edit.variant.json'));
  expect(deps.pin.pinnedConstants().loras).toEqual([]);
  for (const path of [override, fallback]) {
    expect(vi.mocked(readFile).mock.calls.some(([file]) => file === path)).toBe(false);
    expect(vi.mocked(createReadStream).mock.calls.some(([file]) => file === path)).toBe(false);
  }
});

it('streams one exact digest per portrait pin and detects same-size replacements', async () => {
  const real = await composeRealDeps();
  const workflow = join(real.workflowDir, 'qwen-sfhd.portrait.json');
  const bytes = Buffer.alloc(65537, 0xab);
  await writeFile(fallback, Buffer.from([1, 2]));
  for (const last of [0xab, 0xcd]) {
    bytes[bytes.length - 1] = last;
    await writeFile(override, bytes);
    vi.clearAllMocks();
    const { deps } = await real.buildEnsureDeps(workflow);
    const expected = createHash('sha256').update(bytes).digest('hex');
    for (let i = 0; i < 2; i++) {
      expect(deps.pin.pinnedConstants().loras[0].sha256).toBe(expected);
    }
    expect(vi.mocked(readFile).mock.calls.some(([file]) => file === override)).toBe(false);
    expect(vi.mocked(createReadStream).mock.calls).toEqual([[override, { highWaterMark: 65536 }]]);
  }
});

it('tries the local file after a missing override and keeps unknown when both are absent', async () => {
  const real = await composeRealDeps();
  const workflow = join(real.workflowDir, 'qwen-sfhd.portrait.json');
  const digest = async () =>
    (await real.buildEnsureDeps(workflow)).deps.pin.pinnedConstants().loras[0].sha256;
  expect(await digest()).toBe('unknown');
  const bytes = Buffer.from([0, 128, 255]);
  await writeFile(fallback, bytes);
  expect(await digest()).toBe(createHash('sha256').update(bytes).digest('hex'));
});

it('does not build a portrait pin for an empty cast', async () => {
  const path = join(root, 'cast.json');
  await writeFile(path, '[]');
  const real = await composeRealDeps();
  const build = vi.spyOn(real, 'buildEnsureDeps');
  vi.spyOn(real, 'makeBackend').mockResolvedValue({} as Awaited<ReturnType<typeof real.makeBackend>>);
  expect(await main(['cast', '--file', path], real)).toBe(0);
  expect(build).not.toHaveBeenCalled();
});
