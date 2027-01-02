# portrait-forge: how it works

Mapped at 2027-01-02 from commit 40f1e7e by Atlas 1.28.0.

## What this is

9 parts, mostly TypeScript (35 files), JavaScript (8), Astro (3), CSS (2), Python (1) and shell (1). Work enters through 5 doors; the busiest is CI, which reaches 3 parts. It deploys a site to GitHub Pages. portrait-forge is a command of a private package (nothing ships it).

## What changed since 2027-01-01 (1fb3c38)

- CI's push trigger now also names `.githooks/**` and `.prettierrc.json`.
- CI now also checks vitest.config.ts.
- Deploy site to GitHub Pages (.github/workflows/pages.yml) is a new door. It starts on a push to main touching 2 paths; or by hand. It runs site/astro.config.mjs and site/src/.
- site/src/content/docs/ is now read by site/astro.config.mjs.
- site/src/content/docs/handbook/ is now read by site/astro.config.mjs.
- .githooks is a new part, drawn from `.githooks/**`.
- site/astro.config.mjs is new and belongs to no part, so atlas check fails on it against the previous map.
- site/package-lock.json is new and belongs to no part, so atlas check fails on it against the previous map.
- site/package.json is new and belongs to no part, so atlas check fails on it against the previous map.
- And 14 more new files that belong to no part.
- 22 files added and 39 changed content, across 6 parts.

## What comes in

1. **CI.** On a pull request to main; on a push to main touching 12 paths; or by hand. Runs test/bridge/roster.mjs, test/backends/cloud.test.ts, test/backends/file.test.ts and 14 more; builds src/; checks vitest.config.ts.
2. **Atlas.** On a pull request to main except when only **/*.md changes; on a push to main except when only **/*.md changes; or by hand. Runs no file this map can see.
3. **Deploy site to GitHub Pages.** On a push to main touching 2 paths; or by hand. Runs site/astro.config.mjs and site/src/.
4. **OpenSSF Scorecard.** On a `branch_protection_rule` event; on a schedule (`23 11 * * 1`), Monday at 11:23 UTC; or by hand. Runs no file this map can see.
5. **portrait-forge** (a command of a private package, which nothing ships). Runs src/cli.ts.

## What happens through CI

1. The workflow runs 17 files in test; it builds src/ in src; it checks vitest.config.ts in the repository root.

## Who reads the results

CI writes nothing this map can see.

## The other doors

**Atlas** runs no file this map can see.

**Deploy site to GitHub Pages** runs site/astro.config.mjs and site/src/, and deploys the site.

**OpenSSF Scorecard** runs no file this map can see and uploads a SARIF report to code scanning.

**portrait-forge** (a command of a private package, which nothing ships) runs src/cli.ts.

## What breaks what

- **src** is imported by 1 part (scripts), and by 1 more only from tests; it sits on the path of 2 doors.

## What tends to change together

- **src/gate/accept.ts** and **src/gate/lenses.ts** changed together in 4 of 8 commits, inside the src part.

1 file changed together with its own test, as expected.

Confidence is low: fewer than 25 source files reach 10 revisions in the window.

Window: 180 days; a pair counts from 3 shared commits, since 0 source files reach 10 revisions; the floor rises to 10 when 25 do.

## What no test touches

Every code part is touched by at least one test.

scripts is touched by tests only through a spawn: a test runs its files as a child process.

## Written but never read

Every written place has a reader.

## Helpers that look duplicated

No two parts export a helper that looks alike.

## Generated, never hand-edited

- **references/silhouette.png** is written by scripts/make-silhouette.mjs.

## Hand-authored

People write .githooks/, .github/ and the repository root. The data in casts/ and workflows/ is written by no code this map names; 1 write with a path built at run time may land here.

## Where to start

.github/workflows/ci.yml → src/cli.ts → src/ensure.ts → src/registry/registry.ts → src/contracts.ts

Read those in order to follow one pull request end to end.

## What this map cannot see

- 1 write and 1 read use paths built at run time and are not named here.
- 20 writes and 19 reads go to a path their caller passes, not to this repository.
- 2 writes go to the directory the command is run in (_smoke/) or a path their caller passes, not to this repository.
- 2 commands are built at run time and not followed.
- 17 files belong to no part: site/astro.config.mjs, site/package-lock.json, site/package.json and 14 more.
- Statistics confidence is low: fewer than 25 source files reach 10 revisions in the window.

Regenerate with `npx --yes @dogfood-lab/atlas map`.
