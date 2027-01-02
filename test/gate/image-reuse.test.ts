import { expect, it, vi } from 'vitest';
import { judge, rankCandidates } from '../../src/gate/accept.js';
import { createOllamaLens, type Lens } from '../../src/gate/lenses.js';
import type { Question } from '../../src/gate/questions.js';

const question: Question = {
  id: 'face',
  text: 'Face visible?',
  kind: 'contract',
  expected: 'yes',
  required: true,
  targetPhrase: 'face',
  contrastAlternatives: [],
};
const other: Lens = {
  name: 'siglip',
  family: 'siglip',
  async ask() {
    return { answer: 'yes' };
  },
  async same() {
    return { same: true };
  },
};

function fixture() {
  const payloads: string[][] = [];
  const readImage = vi.fn(async (path: string) => Buffer.from(path));
  const fetchFn: typeof fetch = async (_, init) => {
    const { images, content } = JSON.parse(String(init?.body)).messages[0];
    payloads.push(images.map((s: string) => Buffer.from(s, 'base64').toString()));
    const reply = content.includes('"answers"')
      ? { answers: {} }
      : content.includes('"winner"')
        ? { winner: 'b' }
        : content.includes('"same"')
          ? { same: true }
          : { answer: 'yes' };
    return Response.json({ message: { content: JSON.stringify(reply) } });
  };
  const base = createOllamaLens({ readImage, fetchFn });
  return { base, readImage, payloads, lens: base.forAttempt() };
}

it('shares reads across omitted answers and ranking without changing image order or verdicts', async () => {
  const { lens, payloads, readImage } = fixture();
  const candidates = ['a', 'b', 'c'].map((id) => ({ id, imagePath: id }));
  const results = await judge(candidates, [question], [other, lens]);
  const ranked = await rankCandidates(results, lens, 'portrait');
  expect(ranked.map((v) => v.candidateId)).toEqual(['c', 'a', 'b']);
  expect(results.every((v) => v.allRequiredPassed)).toBe(true);
  expect(payloads).toEqual([['a'], ['a'], ['b'], ['b'], ['c'], ['c'], ['a', 'b'], ['b', 'c']]);
  expect(readImage).toHaveBeenCalledTimes(3);
});

it('shares pending reads, evicts failures and never shares between attempts', async () => {
  const { lens, base, readImage, payloads } = fixture();
  readImage.mockRejectedValueOnce(new Error('unreadable'));
  await expect(lens.ask('x', question)).rejects.toThrow('unreadable');
  const bytes = Buffer.from('x');
  const encode = vi.spyOn(bytes, 'toString');
  readImage.mockResolvedValue(bytes);
  await Promise.all([lens.ask('x', question), lens.ask('x', question)]);
  expect(readImage).toHaveBeenCalledTimes(2);
  expect(encode).toHaveBeenCalledTimes(1);
  readImage.mockResolvedValue(Buffer.from('replacement'));
  await base.forAttempt().ask('x', question);
  expect(payloads).toEqual([['x'], ['x'], ['replacement']]);
});

it('limits retained paths and skips oversized encodings', async () => {
  const { lens, readImage } = fixture();
  for (let i = 0; i < 9; i++) await lens.ask(String(i), question);
  await lens.ask('8', question);
  await lens.ask('0', question);
  expect(readImage).toHaveBeenCalledTimes(10);

  const big = vi.fn(async () => Buffer.alloc(3 * 1024 * 1024 + 1));
  const scoped = createOllamaLens({
    readImage: big,
    fetchFn: async () => Response.json({ message: { content: '{}' } }),
  }).forAttempt();
  await scoped.ask('big', question);
  await scoped.ask('big', question);
  expect(big).toHaveBeenCalledTimes(2);
});
