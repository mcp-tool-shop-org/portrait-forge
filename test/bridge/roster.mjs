import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('the installed pcraft resolves nested files, severity raises and dependencies', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'roster-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const nested = join(root, 'chapter', 'cast');
  await mkdir(nested, { recursive: true });
  const badge = { id: 'badge', claim: 'a copper badge', check_type: 'vqa' };
  await writeFile(
    join(root, 'house.contract.json'),
    JSON.stringify({
      id: 'faction:house',
      level: 'faction',
      must_have: [{ ...badge, severity: 'optional' }],
    }),
  );
  await writeFile(
    join(nested, 'guard.contract.json'),
    JSON.stringify({
      id: 'char:guard',
      level: 'character',
      extends: 'faction:house',
      must_have: [
        badge,
        { id: 'mark', claim: 'a star on the badge', check_type: 'vqa', depends_on: 'badge' },
      ],
      must_not: [{ id: 'helmet', claim: 'a helmet' }],
    }),
  );
  const roster = join(root, 'roster.json');
  const out = join(root, 'cast.json');
  await writeFile(
    roster,
    JSON.stringify([{ contract: 'char:guard', id: 'guard', kind: 'npc', name: 'Guard' }]),
  );
  execFileSync(
    process.execPath,
    ['scripts/from-contracts.mjs', '--contracts-dir', root, '--roster', roster, '--out', out],
    { timeout: 30000 },
  );
  const [{ contract }] = JSON.parse(await readFile(out, 'utf8'));
  assert.deepEqual(
    contract.atoms.map((a) => [a.id, a.required, a.expected]),
    [
      ['badge', true, 'yes'],
      ['mark', true, 'yes'],
      ['helmet', true, 'no'],
    ],
  );
  assert.equal(contract.atoms[1].depends_on, 'badge');
  assert.ok(contract.pcraftPrompt.length);
});
