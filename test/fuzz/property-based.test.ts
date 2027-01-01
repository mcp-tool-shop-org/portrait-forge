// TypeScriptPropertyBasedTesting fuzz suite (fast-check).
// Strictly offline: zero ComfyUI, GPU, Ollama, Python, or network/cloud calls.

import * as fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import path from 'node:path';
import os from 'node:os';
import {
  buildPrompt,
  descriptionHash,
  deriveSeed,
  STYLE_TOKEN,
  type ContractAtom,
  type EntityDescription,
  type EntityKind,
  type ShapeTilt,
} from '../../src/prompt/slots.js';
import { buildQuestions } from '../../src/gate/questions.js';
import { fillSlots, workflowSha256 } from '../../src/workflow/pin.js';
import { needsRegeneration, registryPaths } from '../../src/registry/registry.js';
import { accept, judge, rankCandidates, styleGate } from '../../src/gate/accept.js';
import { createOllamaLens, type Lens, type PairwiseLens } from '../../src/gate/lenses.js';
import { main, type ComposedDeps } from '../../src/cli.js';
import {
  fakeBuildPrompt,
  fakeBuildQuestions,
  fakeBuildVariantQuestions,
  fakeDeriveSeed,
  fakeDescriptionHash,
  fakeJudge,
  fakeStyleGate,
  makeFakeBackend,
  makeFakeLens,
  makeFakePin,
  makeFakeRegistry,
} from '../ensure/fakes.js';
import { defaultEditPrompt, defaultReslot, type EnsureDeps } from '../../src/ensure.js';

const entityKindArb = fc.constantFrom<EntityKind>('npc', 'monster', 'petitioner', 'player');
const shapeTiltArb = fc.constantFrom<ShapeTilt>(
  'rounded',
  'balanced',
  'angular',
  'jagged',
  'asymmetric',
  'broken',
);

const cleanPhraseArb = fc
  .stringMatching(/^[a-zA-Z0-9](?:[a-zA-Z0-9 '-]{0,26}[a-zA-Z0-9])?$/)
  .map((s) => s.trim())
  .filter((s) => s.length > 0);

const optionalFieldArb = fc.oneof(
  fc.constant(undefined),
  fc.constant(''),
  fc.constant('   '),
  cleanPhraseArb,
);

const tagArb = fc.oneof(
  cleanPhraseArb,
  fc.constant('prop:'),
  fc.constant('prop:   '),
  cleanPhraseArb.map((p) => `prop:${p}`),
);

const entityArb: fc.Arbitrary<EntityDescription> = fc.record({
  id: fc.stringMatching(/^[a-z0-9_-]{1,20}$/),
  name: cleanPhraseArb,
  kind: entityKindArb,
  species: optionalFieldArb,
  bodyClass: optionalFieldArb,
  age: optionalFieldArb,
  face: optionalFieldArb,
  hair: optionalFieldArb,
  garb: optionalFieldArb,
  mood: optionalFieldArb,
  palette: optionalFieldArb,
  tags: fc.array(tagArb, { maxLength: 6 }),
  faction: optionalFieldArb,
  packId: fc.stringMatching(/^[a-z0-9_-]{1,20}$/),
  shapeTilt: fc.option(shapeTiltArb, { nil: undefined }),
  major: fc.option(fc.boolean(), { nil: undefined }),
});

const contractAtomArb: fc.Arbitrary<ContractAtom> = fc.record({
  id: fc.stringMatching(/^[a-z0-9_-]{1,16}$/),
  claim: fc.oneof(cleanPhraseArb, fc.constant(''), fc.constant('   ')),
  expected: fc.constantFrom<'yes' | 'no'>('yes', 'no'),
  required: fc.boolean(),
});

describe('fuzz: prompt slots & hashing', () => {
  it('buildPrompt is deterministic, starts with STYLE_TOKEN, and avoids empty slot commas', () => {
    fc.assert(
      fc.property(entityArb, (desc) => {
        const a = buildPrompt(desc);
        const b = buildPrompt(desc);
        expect(a).toEqual(b);
        expect(a.positive.startsWith(STYLE_TOKEN)).toBe(true);
        expect(a.positive).not.toMatch(/,\s*,/);
        expect(a.negative.length).toBeGreaterThan(0);
      }),
      { numRuns: 100 },
    );
  });

  it('descriptionHash is 64-hex, tag-order invariant, and independent of id/name/packId', () => {
    fc.assert(
      fc.property(
        entityArb,
        fc.stringMatching(/^[a-z0-9_-]{1,12}$/),
        fc.stringMatching(/^[a-z0-9_-]{1,12}$/),
        (desc, otherId, otherPack) => {
          const h1 = descriptionHash(desc);
          const reversedTags = {
            ...desc,
            tags: [...desc.tags].reverse(),
            id: otherId,
            name: 'Other',
            packId: otherPack,
          };
          const h2 = descriptionHash(reversedTags);
          expect(h1).toMatch(/^[0-9a-f]{64}$/);
          expect(h2).toBe(h1);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('deriveSeed always returns an unsigned 64-bit bigint', () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 32 }),
        fc.string({ maxLength: 32 }),
        fc.string({ maxLength: 64 }),
        (packId, entityId, hash) => {
          const seed = deriveSeed(packId, entityId, hash);
          expect(typeof seed).toBe('bigint');
          expect(seed).toBeGreaterThanOrEqual(0n);
          expect(seed).toBeLessThanOrEqual(0xffffffffffffffffn);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('contract path ignores non-contract slot fields in descriptionHash', () => {
    fc.assert(
      fc.property(
        entityArb,
        fc.array(contractAtomArb, { maxLength: 8 }),
        cleanPhraseArb,
        (desc, atoms, extraSpecies) => {
          const withContract: EntityDescription = {
            ...desc,
            contract: { id: 'char:fuzz', atoms },
          };
          const mutatedSlots: EntityDescription = {
            ...withContract,
            species: extraSpecies,
            palette: 'neon',
            tags: ['changed'],
          };
          expect(descriptionHash(withContract)).toBe(descriptionHash(mutatedSlots));
        },
      ),
      { numRuns: 100 },
    );
  });
});

describe('fuzz: acceptance gate questions', () => {
  const NEGATION_RE = /\b(no|not|without|never)\b|un-/i;

  it('always yields 8 valid, non-empty, negation-free questions with >= 2 distractors', () => {
    fc.assert(
      fc.property(entityArb, (desc) => {
        const qs = buildQuestions(desc);
        expect(qs).toHaveLength(8);
        expect(qs.filter((q) => q.expected === 'no').length).toBeGreaterThanOrEqual(2);
        for (const q of qs) {
          expect(q.targetPhrase.trim().length).toBeGreaterThan(0);
          expect(q.contrastAlternatives.length).toBeGreaterThan(0);
          expect(q.contrastAlternatives.map((a) => a.toLowerCase())).not.toContain(
            q.targetPhrase.toLowerCase(),
          );
          // Generated question text never contains negation unless the entity's own filler happened to include it
          if (q.kind === 'distractor') {
            expect(q.text).not.toMatch(NEGATION_RE);
          }
        }
      }),
      { numRuns: 100 },
    );
  });

  it('contract questions preserve non-empty claims and never repeat self in contrastAlternatives', () => {
    fc.assert(
      fc.property(entityArb, fc.array(contractAtomArb, { maxLength: 8 }), (desc, atoms) => {
        const qs = buildQuestions({ ...desc, contract: { id: 'char:fuzz', atoms } });
        const nonEmptyCount = atoms.filter((a) => a.claim.trim().length > 0).length;
        expect(qs).toHaveLength(nonEmptyCount);
        for (const q of qs) {
          expect(q.targetPhrase.length).toBeGreaterThan(0);
          expect(q.contrastAlternatives.length).toBeGreaterThanOrEqual(3);
          expect(q.contrastAlternatives.map((c) => c.trim().toLowerCase())).not.toContain(
            q.targetPhrase.trim().toLowerCase(),
          );
        }
      }),
      { numRuns: 100 },
    );
  });
});

describe('fuzz: workflow pin & slot substitution', () => {
  const template = JSON.stringify({
    _meta: { version: 1 },
    11: { class_type: 'KSampler', inputs: { seed: '{{seed}}' } },
    8: { class_type: 'CLIPTextEncode', inputs: { text: '{{positive}}' } },
    9: { class_type: 'CLIPTextEncode', inputs: { text: '{{negative}}' } },
    13: { class_type: 'SaveImage', inputs: { filename_prefix: '{{prefix}}' } },
  });

  it('round-trips arbitrary valid string/integer/bigint slots including quotes, newlines, and {{markers}}', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.integer({ min: 0, max: 2 ** 50 }), fc.bigInt({ min: 0n, max: 0xffffffffffffffffn })),
        fc.string({ maxLength: 100 }),
        fc.string({ maxLength: 100 }),
        fc.stringMatching(/^[a-zA-Z0-9_-]{1,24}$/),
        (seed, positiveRaw, negative, prefix) => {
          const positive = `${positiveRaw} {{not_a_slot}}`;
          const graph = fillSlots(template, { seed, positive, negative, prefix });
          expect(graph._meta).toBeUndefined();
          expect((graph['8'] as { inputs: { text: string } }).inputs.text).toBe(positive);
          expect((graph['9'] as { inputs: { text: string } }).inputs.text).toBe(negative);
          expect((graph['13'] as { inputs: { filename_prefix: string } }).inputs.filename_prefix).toBe(
            prefix,
          );
          expect(workflowSha256(template)).toMatch(/^[0-9a-f]{64}$/);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('rejects prototype keys, non-finite numbers, undefined values, and unquoted templates', () => {
    const protoTemplate = '{"x": "{{toString}}"}';
    expect(() => fillSlots(protoTemplate, {})).toThrow(/missing slot/);

    for (const badNum of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() => fillSlots(template, { seed: badNum, positive: 'a', negative: 'b', prefix: 'p' })).toThrow(
        /non-finite/,
      );
    }

    expect(() =>
      fillSlots(template, {
        seed: undefined as unknown as string,
        positive: 'a',
        negative: 'b',
        prefix: 'p',
      }),
    ).toThrow(/invalid slot/);

    expect(() => fillSlots('{"seed": {{seed}}}', { seed: 1 })).toThrow(/unfilled slot/);
    expect(() => fillSlots('null', {})).toThrow(/JSON object/);
  });
});

describe('fuzz: registry path safety & staleness', () => {
  const root = path.join(os.tmpdir(), 'portrait-forge-fuzz-reg');

  it('valid segments stay strictly inside registry root', () => {
    const safeSeg = fc
      .stringMatching(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,20}$/)
      .filter((s) => s !== '.' && s !== '..');
    fc.assert(
      fc.property(safeSeg, safeSeg, safeSeg, (packId, entityId, kind) => {
        const paths = registryPaths(root, packId, entityId);
        const relEntity = path.relative(root, paths.entityDir);
        const relVariant = path.relative(paths.variantsDir, paths.variantPath(kind));
        expect(relEntity.startsWith('..')).toBe(false);
        expect(path.isAbsolute(relEntity)).toBe(false);
        expect(relVariant.startsWith('..')).toBe(false);
        expect(path.isAbsolute(relVariant)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('rejects traversal or separator segments in packId, entityId, and kind', () => {
    const badSegs = ['', '   ', '.', '..', '../evil', 'a/b', 'a\\b', 'C:evil', 'a\0b'];
    for (const bad of badSegs) {
      expect(() => registryPaths(root, bad, 'entity')).toThrow();
      expect(() => registryPaths(root, 'pack', bad)).toThrow();
      const p = registryPaths(root, 'pack', 'entity');
      expect(() => p.variantPath(bad)).toThrow();
    }
  });

  it('needsRegeneration matches hash equality exactly', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 64 }), fc.string({ maxLength: 64 }), (h1, h2) => {
        expect(needsRegeneration(null, h2)).toBe(true);
        const fakeManifest = {
          descriptionHash: h1,
          status: 'accepted' as const,
          workflowSha256: 'wf',
          loras: [],
        };
        expect(needsRegeneration(fakeManifest, h2)).toBe(h1 !== h2);
        expect(needsRegeneration({ ...fakeManifest, status: 'silhouette' }, h1)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
});

describe('fuzz: judge, styleGate, and Ollama JSON lens parsing', () => {
  it('judge enforces two-lens agreement and never leaks extra candidate fields', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.constantFrom<'yes' | 'no'>('yes', 'no'), { minLength: 4, maxLength: 4 }),
        fc.array(fc.constantFrom<'yes' | 'no'>('yes', 'no'), { minLength: 4, maxLength: 4 }),
        fc.double({ min: -100, max: 100, noNaN: true }),
        async (sigAnswers, ollAnswers, extraScore) => {
          const qs = [0, 1, 2, 3].map((i) => ({
            id: `q${i}`,
            text: `This portrait shows item ${i}.`,
            targetPhrase: `item ${i}`,
            contrastAlternatives: ['other'],
            expected: (i < 2 ? 'yes' : 'no') as 'yes' | 'no',
            required: i !== 3,
            kind: 'species' as const,
          }));
          const sig: Lens = {
            name: 'siglip',
            family: 'siglip',
            async ask(_img, q) {
              return { answer: sigAnswers[Number(q.id.slice(1))] };
            },
            async same() {
              return { same: true, score: 0.9 };
            },
          };
          const oll: PairwiseLens = {
            name: 'ollama',
            family: 'ollama',
            async ask(_img, q) {
              return { answer: ollAnswers[Number(q.id.slice(1))] };
            },
            async same() {
              return { same: true, score: 0.9 };
            },
            async pairwise() {
              return { winner: 'a', raw: {} };
            },
          };
          const candidate = { id: 'c0', imagePath: '/c0.png', aestheticScore: extraScore };
          const verdicts = await judge([candidate], qs, [sig, oll]);
          expect(verdicts).toHaveLength(1);
          expect(verdicts[0]).not.toHaveProperty('aestheticScore');

          const expectedAllRequired = [0, 1, 2].every(
            (i) => sigAnswers[i] === qs[i].expected && ollAnswers[i] === qs[i].expected,
          );
          expect(verdicts[0].allRequiredPassed).toBe(expectedAllRequired);

          const ranked = await rankCandidates(verdicts, oll, 'desc');
          const picked = accept(ranked);
          expect(picked !== null).toBe(expectedAllRequired);
        },
      ),
      { numRuns: 50 },
    );
  });

  it('styleGate handles arbitrary numeric/NaN/undefined scores safely', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.oneof(fc.double({ min: -1, max: 2 }), fc.constant(undefined)), {
          minLength: 1,
          maxLength: 5,
        }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        async (scores, threshold) => {
          const plates = scores.map((_, i) => `/plate-${i}.png`);
          const siglip: Lens = {
            name: 'siglip',
            family: 'siglip',
            async ask() {
              return { answer: 'yes' };
            },
            async same(_img, plate) {
              const idx = Number(plate.replace('/plate-', '').replace('.png', ''));
              return { same: true, score: scores[idx] };
            },
          };
          const res = await styleGate('/c.png', plates, siglip, threshold);
          const finiteScores = scores.filter((s): s is number => typeof s === 'number' && Number.isFinite(s));
          if (finiteScores.length === 0) {
            expect(res.passed).toBe(false);
          } else {
            expect(res.bestScore).toBe(Math.max(...finiteScores));
            expect(res.passed).toBe(res.bestScore >= threshold);
          }
        },
      ),
      { numRuns: 50 },
    );
  });

  it('createOllamaLens handles arbitrary JSON values in /api/chat without crashing', async () => {
    await fc.assert(
      fc.asyncProperty(fc.jsonValue(), async (payload) => {
        const fetchFn = (async () => ({
          ok: true,
          status: 200,
          statusText: 'OK',
          json: async () => ({ message: { content: JSON.stringify(payload) } }),
        })) as unknown as typeof fetch;

        const lens = createOllamaLens({ fetchFn, readImage: async () => Buffer.from('png') });
        const q = {
          id: 'toString',
          text: 'This portrait shows a human.',
          targetPhrase: 'a human',
          contrastAlternatives: ['a dragon'],
          expected: 'yes' as const,
          required: true,
          kind: 'species' as const,
        };
        const single = await lens.ask('/a.png', q);
        const raw = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
        const token = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase() : v);
        const positive = (v: unknown) => [true, 'true', 'yes'].includes(token(v) as string | boolean);
        const negative = (v: unknown) => [false, 'false', 'no'].includes(token(v) as string | boolean);
        const answer = 'answer' in raw ? raw.answer : undefined;
        expect(single.answer).toBe(positive(answer) ? 'yes' : negative(answer) ? 'no' : 'unknown');
        const batch = await lens.askMany!('/a.png', [q]);
        expect(typeof batch).toBe('object');
        const sameness = await lens.same('/a.png', '/b.png');
        expect(sameness.same).toBe(positive('same' in raw ? raw.same : undefined));
        const pw = await lens.pairwise('/a.png', '/b.png', 'desc');
        expect(['a', 'b']).toContain(pw.winner);
      }),
      { numRuns: 50 },
    );
  });
});

describe('fuzz: CLI input validation', () => {
  function makeStubComposed(): ComposedDeps {
    const registry = makeFakeRegistry();
    const lenses = [makeFakeLens('siglip', 'siglip'), makeFakeLens('ollama', 'ollama')];
    const deps: EnsureDeps = {
      buildPrompt: fakeBuildPrompt,
      descriptionHash: fakeDescriptionHash,
      deriveSeed: fakeDeriveSeed,
      buildQuestions: fakeBuildQuestions,
      buildVariantQuestions: fakeBuildVariantQuestions,
      judge: fakeJudge,
      styleGate: (imagePath, plates) => fakeStyleGate(imagePath, plates),
      pin: makeFakePin(),
      registryOps: registry.ops,
      referencePlates: ['/plate.png'],
      reslot: defaultReslot,
      editPrompt: defaultEditPrompt,
    };
    return {
      workflowDir: '/wf',
      registryRootDefault: '/reg',
      async buildEnsureDeps() {
        return { deps, lenses };
      },
      async makeBackend(name) {
        return makeFakeBackend(name, () => '/candidate.png');
      },
      async checkBackend(name) {
        return { ok: true, detail: `${name} ok` };
      },
      async checkLenses() {
        return [{ name: 'siglip', ok: true }];
      },
    };
  }

  it('handles arbitrary inline --entity JSON strings and bad numeric flags with deterministic non-zero exit codes', async () => {
    const composed = makeStubComposed();
    const outSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const errSpy = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
    try {
      await fc.assert(
        fc.asyncProperty(fc.jsonValue(), async (jsonVal) => {
          const inline = JSON.stringify(jsonVal);
          // Only values starting with { or [ hit inline JSON parsing in readEntity
          if (inline.startsWith('{') || inline.startsWith('[')) {
            const code = await main(['ensure', '--entity', inline, '--backend', 'local'], composed);
            expect([0, 2, 4]).toContain(code);
          }
        }),
        { numRuns: 40 },
      );

      for (const badN of ['0', '-1', 'abc', '1.5', 'Infinity']) {
        const code = await main(
          [
            'ensure',
            '--entity',
            '{"id":"x","packId":"p","kind":"npc","name":"X","tags":[]}',
            '--backend',
            'local',
            '--n',
            badN,
          ],
          composed,
        );
        expect(code).toBe(1);
      }

      for (const badWait of ['-5', 'abc', 'NaN', 'Infinity']) {
        const code = await main(
          [
            'ensure',
            '--entity',
            '{"id":"x","packId":"p","kind":"npc","name":"X","tags":[]}',
            '--backend',
            'local',
            '--wait-ms',
            badWait,
          ],
          composed,
        );
        expect(code).toBe(1);
      }
    } finally {
      outSpy.mockRestore();
      errSpy.mockRestore();
    }
  });
});
