import { createServer } from 'node:http';
import { once } from 'node:events';
import { expect, it } from 'vitest';
import { judge } from '../../src/gate/accept.js';
import { createOllamaLens, type Lens } from '../../src/gate/lenses.js';
import type { Question } from '../../src/gate/questions.js';

const questions: Question[] = [
  {
    id: 'face',
    kind: 'contract',
    text: 'Face visible?',
    expected: 'yes',
    required: true,
    targetPhrase: 'face',
    contrastAlternatives: [],
  },
  {
    id: 'hat',
    kind: 'contract',
    text: 'Wearing a hat?',
    expected: 'no',
    required: true,
    targetPhrase: 'hat',
    contrastAlternatives: [],
  },
];

const other: Lens = {
  name: 'siglip',
  family: 'siglip',
  async ask(_, q) {
    return { answer: q.expected };
  },
  async same() {
    return { same: true };
  },
};

it.each([
  {
    name: 'truncated',
    responses: ['{"answers":{"face":', '{"answer":"yes"}', '{"answer":"no"}'],
    passed: true,
  },
  {
    name: 'partly malformed',
    responses: ['{"answers":{"face":true,"hat":"maybe"}}', '{"answer":"no"}'],
    passed: true,
  },
  { name: 'ambiguous retry', responses: ['{"answers":{"face":true}}', '{"answer":["no"]}'], passed: false },
  { name: 'truncated retry', responses: ['{"answers":{"face":true}}', '{"answer":'], passed: false },
])('judge handles $name over HTTP with bounded retries', async ({ responses, passed }) => {
  const prompts: string[] = [];
  const server = createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/api/chat' || prompts.length >= responses.length) {
      res.writeHead(400).end();
      return;
    }
    let body = '';
    for await (const chunk of req) body += chunk;
    const content = responses[prompts.length];
    prompts.push(JSON.parse(body).messages[0].content);
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ message: { content } }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Missing loopback port');
    const lens = createOllamaLens({
      host: `http://127.0.0.1:${address.port}`,
      readImage: async () => Buffer.from('fixture'),
    });
    const [result] = await judge([{ id: 'candidate', imagePath: 'test.png' }], questions, [other, lens]);
    expect(prompts).toHaveLength(responses.length);
    expect(prompts[0]).toContain('[face]');
    expect(prompts.at(-1)).toContain('Wearing a hat?');
    expect(result.questionResults[0].passed).toBe(true);
    expect(result.questionResults[1].answers.ollama).toBe(passed ? 'no' : 'unknown');
    expect(result.allRequiredPassed).toBe(passed);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
