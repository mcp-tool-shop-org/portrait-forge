# portrait-forge: how it works

Mapped at 2026-12-05 from commit 30c8b9c by Atlas 1.28.0.

## What this is

8 parts, mostly TypeScript (28 files), JavaScript (6), Python (1) and shell (1). Work enters through 2 doors; the busiest is portrait-forge, which reaches 1 part. portrait-forge is a command of a private package (nothing ships it).

## What changed since 2026-12-05 (c7ee42d)

- Atlas (.github/workflows/atlas.yml) is a new door. It starts on a pull request to main except when only **/*.md changes; on a push to main except when only **/*.md changes; or by hand. It runs no file this map can see.
- .github is a new part, drawn from `.github/**`.
- 3 files added, across 2 parts.

## What comes in

1. **portrait-forge** (a command of a private package, which nothing ships). Runs src/cli.ts.
2. **Atlas.** On a pull request to main except when only **/*.md changes; on a push to main except when only **/*.md changes; or by hand. Runs no file this map can see.

## What happens through portrait-forge

1. The command runs src/cli.ts in src.
   1. Inside src/cli.ts, `main` does, in order: `ensure.ts` (4 steps).

## Who reads the results

portrait-forge writes nothing this map can see.

## The other doors

**Atlas** runs no file this map can see.

## What breaks what

- **src** is imported by 1 part (scripts), and by 1 more only from tests; it sits on the path of 1 door.

## What tends to change together

No two source files changed together often enough to name.

Window: 180 days; a pair counts from 3 shared commits, since the window holds fewer than 30 qualifying commits.

## What no test touches

- **scripts** is imported by no test.

11 test files run in no workflow: test/backends/cloud.test.ts, test/backends/file.test.ts, test/backends/local.test.ts and 8 more.

## Written but never read

Every written place has a reader.

## Helpers that look duplicated

No two parts export a helper that looks alike.

## Generated, never hand-edited

- **references/silhouette.png** is written by scripts/make-silhouette.mjs.

## Hand-authored

People write .github/ and the repository root. The data in casts/ and workflows/ is written by no code this map names; 1 write with a path built at run time may land here.

## Where to start

src/cli.ts → src/ensure.ts → src/contracts.ts

Read those in order to follow one run of portrait-forge end to end.

## What this map cannot see

- 1 write and 1 read use paths built at run time and are not named here.
- 20 writes and 20 reads go to a path their caller passes, not to this repository.
- 2 writes go to the directory the command is run in (_smoke/) or a path their caller passes, not to this repository.
- 1 command is built at run time and not followed.
- Statistics confidence is low: fewer than 30 qualifying commits in the window, and fewer than 25 source files reach 10 revisions.

Regenerate with `npx --yes @dogfood-lab/atlas map`.
