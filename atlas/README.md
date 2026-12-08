# portrait-forge: how it works

Mapped at 2026-12-08 from commit 6a92575 by Atlas 1.28.0.

## What this is

8 parts, mostly TypeScript (29 files), JavaScript (6), Python (1) and shell (1). Work enters through 4 doors; the busiest is CI, which reaches 2 parts. portrait-forge is a command of a private package (nothing ships it).

## What changed since 2026-12-05 (30c8b9c)

- CI (.github/workflows/ci.yml) is a new door. It starts on a pull request to main touching 9 paths; on a push to main touching 9 paths; or by hand. It runs test/backends/cloud.test.ts, test/backends/file.test.ts, test/backends/local.test.ts and 7 more. It builds src/.
- OpenSSF Scorecard (.github/workflows/scorecard.yml) is a new door. It starts on a `branch_protection_rule` event; on a schedule (`23 11 * * 1`), Monday at 11:23 UTC; or by hand. It runs no file this map can see.
- tsconfig.json is now read by .github/workflows/ci.yml.
- 5 files added and 15 changed content, across 4 parts.

## What comes in

1. **CI.** On a pull request to main touching 9 paths; on a push to main touching 9 paths; or by hand. Runs test/backends/cloud.test.ts, test/backends/file.test.ts, test/backends/local.test.ts and 9 more; builds src/.
2. **Atlas.** On a pull request to main except when only **/*.md changes; on a push to main except when only **/*.md changes; or by hand. Runs no file this map can see.
3. **OpenSSF Scorecard.** On a `branch_protection_rule` event; on a schedule (`23 11 * * 1`), Monday at 11:23 UTC; or by hand. Runs no file this map can see.
4. **portrait-forge** (a command of a private package, which nothing ships). Runs src/cli.ts.

## What happens through CI

1. The workflow runs 12 files in test; it builds src/ in src.

## Who reads the results

CI writes nothing this map can see.

## The other doors

**Atlas** runs no file this map can see.

**OpenSSF Scorecard** runs no file this map can see and uploads a SARIF report to code scanning.

**portrait-forge** (a command of a private package, which nothing ships) runs src/cli.ts.

## What breaks what

- **src** is imported by 1 part (scripts), and by 1 more only from tests; it sits on the path of 2 doors.

## What tends to change together

No two source files changed together often enough to name.

Window: 180 days; a pair counts from 3 shared commits, since the window holds fewer than 30 qualifying commits.

## What no test touches

- **scripts** is imported by no test.

## Written but never read

Every written place has a reader.

## Helpers that look duplicated

No two parts export a helper that looks alike.

## Generated, never hand-edited

- **references/silhouette.png** is written by scripts/make-silhouette.mjs.

## Hand-authored

People write .github/ and the repository root. The data in casts/ and workflows/ is written by no code this map names; 1 write with a path built at run time may land here.

## Where to start

.github/workflows/ci.yml → src/cli.ts → src/ensure.ts → src/contracts.ts

Read those in order to follow one pull request end to end.

## What this map cannot see

- 1 write and 1 read use paths built at run time and are not named here.
- 20 writes and 20 reads go to a path their caller passes, not to this repository.
- 2 writes go to the directory the command is run in (_smoke/) or a path their caller passes, not to this repository.
- 1 command is built at run time and not followed.
- Statistics confidence is low: fewer than 30 qualifying commits in the window, and fewer than 25 source files reach 10 revisions.

Regenerate with `npx --yes @dogfood-lab/atlas map`.
