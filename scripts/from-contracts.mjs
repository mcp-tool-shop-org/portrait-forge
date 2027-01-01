#!/usr/bin/env node
// Build a cast file from prompt-craft contracts (Director ruling 2026-09-02:
// descriptions are contract atoms, never hand-written prose). For every
// roster entry: resolve the character contract and its `extends` faction
// (faction atoms first, prompt-craft's own order), run `pcraft synth --json`
// as the validator and provenance witness, and emit an EntityDescription
// carrying `contract: { id, atoms, pcraftPrompt }`.
//
// Usage: node scripts/from-contracts.mjs --roster casts/<pack>.roster.json --contracts-dir <dir> --out casts/<pack>.json
// Roster: [{ "contract": "char:pilgrim", "id": "pilgrim", "name": "Suspicious Pilgrim", "kind": "npc", "tags": [...], "major": false }]
// Env: PCRAFT and PCRAFT_PYTHON should point to the CLI and interpreter of the same environment.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const flag = (n) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : undefined;
};
const rosterPath = flag('--roster');
const contractsDir = flag('--contracts-dir');
const outPath = flag('--out');
if (!rosterPath || !contractsDir || !outPath) {
  console.error('usage: from-contracts --roster <json> --contracts-dir <dir> --out <json>');
  process.exit(1);
}
const pcraft = process.env.PCRAFT ?? 'pcraft';

// "pcraft resolve" records a human decision on a receipt. Contract resolution
// lives in the Python store used by synth. Load the entire roster in one process.
const pythonName = process.platform === 'win32' ? 'python.exe' : 'python3';
const python =
  process.env.PCRAFT_PYTHON ?? (dirname(pcraft) === '.' ? pythonName : join(dirname(pcraft), pythonName));

function resolveContracts(ids) {
  const program = [
    'import json, sys',
    'from pathlib import Path',
    'from pcraft.sample import load_store',
    'store = load_store([Path(sys.argv[1])])',
    'def resolve(key):',
    '    doc = store.resolve(key)',
    '    return {group: [atom.model_dump(mode="json") for atom in getattr(doc, group)]',
    '            for group in ("must_have", "must_not")}',
    'print(json.dumps({key: resolve(key) for key in json.load(sys.stdin)}))',
  ].join('\n');
  const result = spawnSync(python, ['-I', '-c', program, contractsDir], {
    input: JSON.stringify([...new Set(ids)]),
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('pcraft contract resolution failed: ' + result.stderr.slice(-800));
  return JSON.parse(result.stdout);
}

function atomsOf(contract) {
  // Palette measurement remains authoritative in pcraft gate, never a VLM question.
  const toAtom = (expected) => (atom) => ({
    id: atom.id,
    claim: atom.claim,
    expected,
    required: atom.severity === 'required' && atom.check_type !== 'palette',
    ...(atom.depends_on ? { depends_on: atom.depends_on } : {}),
  });
  return [...contract.must_have.map(toAtom('yes')), ...contract.must_not.map(toAtom('no'))];
}

function synth(id) {
  const r = spawnSync(pcraft, ['synth', '--contract', id, '--contracts-dir', contractsDir, '--json'], {
    encoding: 'utf8',
  });
  if (r.status !== 0)
    throw new Error(`pcraft synth ${id} exited ${r.status}: ${(r.stderr || r.stdout || '').slice(0, 400)}`);
  const out = r.stdout;
  const i = out.indexOf('{');
  return JSON.parse(out.slice(i));
}

const roster = JSON.parse(await readFile(rosterPath, 'utf8'));
const byId = resolveContracts(roster.map((entry) => entry.contract));
const cast = [];
for (const entry of roster) {
  const contract = byId[entry.contract];
  if (!contract) throw new Error(`roster names ${entry.contract} but no such contract under ${contractsDir}`);
  const result = synth(entry.contract);
  const atoms = atomsOf(contract);
  cast.push({
    id: entry.id,
    name: entry.name,
    kind: entry.kind,
    tags: entry.tags ?? [],
    packId: entry.packId ?? roster.packId ?? 'starter-fantasy',
    ...(entry.faction ? { faction: entry.faction } : {}),
    ...(entry.major !== undefined ? { major: entry.major } : {}),
    ...(entry.shapeTilt ? { shapeTilt: entry.shapeTilt } : {}),
    contract: { id: entry.contract, atoms, pcraftPrompt: result.prompt },
  });
  console.log(
    `${entry.id}: ${entry.contract} -> ${atoms.length} atoms (${atoms.filter((a) => a.expected === 'no').length} must_not); pcraft synth ok`,
  );
}
await writeFile(outPath, JSON.stringify(cast, null, 2) + '\n');
console.log(`wrote ${outPath} (${cast.length} entities)`);
