// The portrait registry (design law §5; BUILD_SPEC.md Builder B,
// src/registry/registry.ts). Filesystem layout, cache eligibility
// and the silhouette fallback (design
// law §3, finding 36: "no wrong face ever ships") live here as primitives
// that the orchestrator (Builder C's src/ensure.ts) calls -- this module
// does not itself drive a backend or the gate.
import { promises as fs } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { LensVote } from '../contracts.js';

export interface LoraRef {
  name: string;
  sha256: string;
  strength: number;
}

export interface AcceptedQuestionRecord {
  q: string;
  expected: 'yes' | 'no';
  answer: LensVote;
}

// design law §5: `manifest.json` = `{ descriptionHash, prompt, seed,
// workflowId, workflowSha256, loras: [{ name, sha256, strength }], backend,
// model, accepted: { questions: [{ q, expected, answer }], styleScore },
// identity: { variant: score } }`.
export interface Manifest {
  descriptionHash: string;
  prompt: string;
  /** Serialized decimal string -- `deriveSeed` returns a bigint and JSON
   * has no bigint literal. */
  seed: string;
  workflowId: string;
  workflowSha256: string;
  loras: LoraRef[];
  backend: string;
  model: string;
  /** Not in the design law's literal manifest shape, but required to tell
   * a silhouette fallback apart from a real accepted portrait when reading
   * the manifest back (finding 36). */
  status: 'accepted' | 'silhouette';
  accepted?: {
    questions: AcceptedQuestionRecord[];
    styleScore: number;
  };
  identity?: Record<string, number>;
}

export interface RegistryPaths {
  entityDir: string;
  canonicalPath: string;
  variantsDir: string;
  manifestPath: string;
  variantPath(kind: string): string;
}

function assertSafeSegment(parentDir: string, segment: string, label: string): string {
  if (
    typeof segment !== 'string' ||
    segment.trim().length === 0 ||
    segment === '.' ||
    segment === '..' ||
    /[/\\:\0]/.test(segment)
  ) {
    throw new Error(`portrait-forge: invalid ${label}: ${JSON.stringify(segment)}`);
  }
  const parentResolved = resolve(parentDir);
  const childResolved = resolve(parentResolved, segment);
  if (!childResolved.startsWith(parentResolved + sep)) {
    throw new Error(`portrait-forge: ${label} escapes registry root: ${JSON.stringify(segment)}`);
  }
  return segment;
}

/** design law §5: `<root>/<packId>/<entityId>/canonical.png`,
 * `variants/<kind>.png`, `manifest.json`. */
export function registryPaths(root: string, packId: string, entityId: string): RegistryPaths {
  const safePack = assertSafeSegment(root, packId, 'packId');
  const packDir = join(root, safePack);
  const safeEntity = assertSafeSegment(packDir, entityId, 'entityId');
  const entityDir = join(packDir, safeEntity);
  const variantsDir = join(entityDir, 'variants');
  return {
    entityDir,
    canonicalPath: join(entityDir, 'canonical.png'),
    variantsDir,
    manifestPath: join(entityDir, 'manifest.json'),
    variantPath: (kind: string) => {
      const safeKind = assertSafeSegment(variantsDir, kind, 'variant kind');
      return join(variantsDir, `${safeKind}.png`);
    },
  };
}

/** Returns `null` when no manifest exists yet (a brand-new entity). Any
 * other read/parse failure propagates. */
export async function readManifest(paths: RegistryPaths): Promise<Manifest | null> {
  try {
    const raw = await fs.readFile(paths.manifestPath, 'utf8');
    return JSON.parse(raw) as Manifest;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw err;
  }
}

export async function writeManifest(paths: RegistryPaths, manifest: Manifest): Promise<void> {
  await fs.mkdir(paths.entityDir, { recursive: true });
  await fs.writeFile(paths.manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
}

type RenderPin = Pick<Manifest, 'workflowSha256' | 'loras'>;

/** The two-argument form checks acceptance and description. Renderers also
 * supply their current pin so a changed workflow or LoRA stack invalidates the portrait. */
export function needsRegeneration(
  existing: (Pick<Manifest, 'descriptionHash' | 'status'> & RenderPin) | null,
  descriptionHash: string,
  current?: RenderPin,
): boolean {
  if (existing?.status !== 'accepted' || existing.descriptionHash !== descriptionHash) return true;
  if (!current) return false;
  if (existing.workflowSha256 !== current.workflowSha256 || !Array.isArray(existing.loras)) return true;
  return current.loras.length !== existing.loras.length || current.loras.some((lora, i) => {
    const saved = existing.loras[i];
    return saved?.name !== lora.name || saved.sha256 !== lora.sha256 || saved.strength !== lora.strength;
  });
}

export async function writeCanonical(paths: RegistryPaths, imageBytes: Uint8Array): Promise<void> {
  await fs.mkdir(paths.entityDir, { recursive: true });
  await fs.writeFile(paths.canonicalPath, imageBytes);
}

export async function writeVariant(paths: RegistryPaths, kind: string, imageBytes: Uint8Array): Promise<void> {
  await fs.mkdir(paths.variantsDir, { recursive: true });
  await fs.writeFile(paths.variantPath(kind), imageBytes);
}

const __dirname = fileURLToPath(new URL('.', import.meta.url));
// Two levels up from src/registry/ (or dist/registry/, tsc mirrors the
// layout) is the repo root, where the bundled placeholder lives.
const DEFAULT_SILHOUETTE_SOURCE = join(__dirname, '..', '..', 'references', 'silhouette.png');

/**
 * design law §3, finding 36 / BUILD_SPEC.md Builder B: "silhouette after
 * two failed rounds with a bundled `references/silhouette.png`." Writes the
 * bundled placeholder as the entity's canonical image and marks the
 * manifest `status: 'silhouette'` so a later read can tell a placeholder
 * apart from an accepted portrait (never re-accepted as if it passed the
 * gate). `sourcePath` is injectable for tests.
 */
export async function writeSilhouette(
  paths: RegistryPaths,
  sourcePath: string = DEFAULT_SILHOUETTE_SOURCE,
): Promise<void> {
  await fs.mkdir(paths.entityDir, { recursive: true });
  const bytes = await fs.readFile(sourcePath);
  await fs.writeFile(paths.canonicalPath, bytes);
}
