# CI and scripts

Reference for what CI runs and how root scripts reach it. Source of truth: `.github/workflows/ci.yml`,
root `package.json`, `turbo.json`, `packages/ui/package.json`, `packages/ui/vitest.config.ts`,
`packages/ui/.size-limit.json`.

## CI jobs

`ci.yml` runs on every pull request, on pushes to `main` and nightly on `main`. Runs share one
concurrency group per ref: a PR run cancels its predecessor; on `main` a running run finishes, and a
newer push replaces a run still queued, so a burst of merges tests the tip once.

| Job        | Runs on                                                                            | What it runs                                                                                                                                               |
| ---------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build`    | Node 22 (single-entry matrix)                                                      | Install, then the steps below                                                                                                                              |
| `visual`   | Playwright container, Node 22                                                      | Layer 3 parity, token resolution, offline fonts, Layer 1 and 2 baselines, interaction                                                                      |
| `contrast` | Playwright container, Node 22; a three-shard matrix (`contrast 1/3` to `3/3`)      | axe `color-contrast` in both themes: on a PR the stories its diff reaches, on `main` every story (`--shard=i/3`); each shard uploads `contrast-report-<i>` |
| `check`    | Playwright container, Node 22; always runs; needs `build`, `visual` and `contrast` | all-green over `needs`, then audit, stories axe and play functions (see below)                                                                             |

`react-next.yml` is a separate, advisory workflow on pushes to `main`, nightly and manual dispatch, never on a PR. It is not in `check.needs` and
is never a required check, so it never blocks a merge. Advisory: green check, result in the summary and a warning annotation (the test step is `continue-on-error`, then a summary table of passed/failed tests and files plus the step outcome. The `::warning::` fires whenever the unit step failed, keyed on its outcome rather than the JSON counts, so type-check errors and files that fail to load are never silent).

| Job                | Runs on | What it runs                                                                                                                                                                                          |
| ------------------ | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `react-19-rnw-021` | Node 22 | Installs, then overrides `react`, `react-dom` and `react-native-web` to 19 / 19 / 0.21 in the job's checkout (nothing committed), and runs the `threads`, `local-time` and `types` unit projects once |

### `build` steps

| Step          | Command                                                    | Notes                                                                                                                                   |
| ------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Verify        | `pnpm verify:unit`                                         | See below                                                                                                                               |
| Release bump  | `node packages/ui/scripts/check-release-bump.mjs --base …` | Pull requests only. A version change must bump at least as far as the API report diff requires; skips when the version matches the base |
| Package shape | `pnpm check:package`                                       | publint `--strict` plus attw on the packed tarball                                                                                      |
| Bundle budget | `pnpm --filter @titan-design/react-ui size`                | Reads the `dist/` that Verify built                                                                                                     |
| Import cycles | `pnpm --filter @titan-design/react-ui check:cycles`        |                                                                                                                                         |

`verify:unit` (root `package.json`) runs in order: `format:check`, `lint`, `type-check`, `build`,
`api:check`, `docs:check`, `type-check:examples`, `test:unit:ci`, `arch:check`.
`pnpm verify` is `verify:unit` plus `test:axe`.

### Turbo cache

A pull request restores `.turbo/cache` from the newest entry a push to `main` saved for the same
lockfile and Node version, so a task whose inputs match replays instead of running. Only a push to
`main` saves, and it never restores, so every merged tree runs in full. A replay is as strong as a run
only while turbo hashes every file a task reads: a task that reads files outside its package lists
them in `inputs` with `$TURBO_ROOT$` (as `test:unit` and `test:unit:ci` do in `turbo.json`).

### `visual` steps

| Step                         | Script (package `@titan-design/react-ui`) |
| ---------------------------- | ----------------------------------------- |
| Layer 3 HTML vs React parity | `test:visual:compare`                     |
| Token resolution             | `test:visual:tokens`                      |
| Offline fonts                | `test:offline-fonts`                      |
| Capture proof                | `test:capture`                            |
| Layer 1 component baselines  | `test:visual:baseline`                    |
| Layer 2 story baselines      | `test:visual:stories`                     |
| Interaction                  | `playwright test --project=interaction`   |

On failure the job regenerates the Layer 1 and Layer 2 baselines and uploads them as the
`component-visual-baselines` and `storybook-visual-baselines` artifacts, plus
`layer2-failure-results` and `playwright-failure-diagnostics`. Refresh committed `*-chromium-linux.png`
baselines from those artifacts. See `docs/test-layers.md`.

### `contrast` job

`contrast` runs `packages/ui/tests/visual/contrast.spec.ts` through `playwright.contrast.config.ts`
in three Playwright shards, each on its own static Storybook build: one test per story and theme, axe
`color-contrast` in Chromium, compared with `packages/ui/tests/visual/contrast-stories-baseline.json`.
Each story renders under the paused clock, the clock runs forward 5 s so animations and the theme
switch settle, and axe samples at that frozen instant. Stories tagged `play` are left out (their play
function drives the render in real time); a blank render is recorded and skipped. The baseline may
only shrink: a pair or count above it fails, and a pair or count that no longer occurs fails as stale.
`check` needs it (all-green requires every job in the workflow to be in `check.needs`), so it gates
merges through `check`.

On a pull request each shard first runs `packages/ui/scripts/contrast-stories.mjs`, which picks the
story files the diff reaches: changed story files and story files importing a changed module, through
any number of imports. It also picks the stories whose entries in the baseline or blank list the PR
edits, read against the PR base through the contents API. A subset runs whole on shard 1, and
shards 2 and 3 end green without running. With nothing selected every shard ends green. These select
the full three-shard run instead: a change under `src/theme/` (other than tests and stories), to
`.storybook/`, the Tailwind, PostCSS, Vite or Playwright config, the contrast harness, the selector,
the manifests or lockfile, or `ci.yml`; a module the Storybook preview imports; more than a third of
the story files; and any API error. Pushes to `main` and the nightly run always check every story,
so a regression in a story the diff cannot reach shows there.

Each shard uploads its report (`contrast-report-<i>`, one JSON line per story-theme) whether it
passed or failed. Local Chromium can disagree with the container's, so regenerate the committed
baseline from those artifacts: download the files (three on `main`, one on a PR subset) and run
`node packages/ui/scripts/update-contrast-stories-baseline.mjs <files> --allow-increase`.
`pnpm contrast:baseline` with no files runs the suite locally first. Without `--allow-increase` the
script refuses to add an entry or raise a count.

### `check` steps

The ruleset requires `check`. Its first step fails the job when `build`, `visual` or `contrast`
failed, was cancelled or is missing from `needs`, and every later step then skips.

| Step                 | Command                                     | Notes                                  |
| -------------------- | ------------------------------------------- | -------------------------------------- |
| all-green            | `HJewkes/ci/actions/all-green`              | Over `needs`                           |
| Rendered UI changed? | `node packages/ui/scripts/visual-paths.mjs` | Pull requests only                     |
| Audit                | `scripts/audit-retry.sh`                    | Always; reads the lockfile, no install |
| Stories axe          | `pnpm test:axe`                             | Skipped when the classifier says no    |
| Storybook play       | `pnpm test:storybook`                       | Skipped when the classifier says no    |

### Path gate

On a pull request, `visual` and `check` each run `packages/ui/scripts/visual-paths.mjs` (`contrast`
has its own selector, above). When none of the PR's changed paths matches `RENDERED_UI_PATTERNS`,
`visual` skips its layers and `check` skips stories axe and play; both still report green. If the changed paths cannot be listed, everything runs.
A push to `main` always runs everything. A new input to any gated step needs a pattern there.

## Argument passthrough

Root scripts are `turbo run <task>`. Arguments need a second `--`: the first is consumed by pnpm, the
second by Turbo.

```sh
pnpm test -- -- --run --coverage
```

## Registering a script

| Step | File                                                          |
| ---- | ------------------------------------------------------------- |
| 1    | Add the script to the package's `package.json`                |
| 2    | Add `"<task>": "turbo run <task>"` to the root `package.json` |
| 3    | Add a `<task>` entry under `tasks` in `turbo.json`            |

A root `turbo run <task>` script without a `turbo.json` task fails. `packages/ui/src/arch/turbo-tasks.test.ts`
catches it in `pnpm test`: it fails for every task a root script runs through `turbo run` that `turbo.json`
does not declare.

### Root scripts that bypass Turbo

| Script              | Calls                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------ |
| `catalog`           | `pnpm --filter @titan-design/react-ui catalog`                                             |
| `arch:check`        | `pnpm --filter @titan-design/react-ui exec vitest run …freshness.test.ts`                  |
| `verify`            | `pnpm verify:unit && pnpm test:axe`                                                        |
| `verify:unit`       | A chain of `pnpm` scripts; `test:unit:ci` is the root `turbo run test:unit:ci` passthrough |
| `arch:graph`        | `node scripts/arch-graph.mjs`                                                              |
| `review`            | `node packages/review-harness/src/cli.ts`                                                  |
| `audit:stories`     | `node packages/ui/scripts/audit-stories.mjs`                                               |
| `contrast:baseline` | `pnpm --filter @titan-design/react-ui test:visual:contrast:update`                         |

`arch:graph -- --add <file>` is the fix the `arch:check` freshness test asks for when a barrel
exports a component with no graph node: it writes that node's block and leaves every other byte of
`packages/ui/src/arch/arch-graph.json` as committed. When the test names a node whose file is gone,
delete that block by hand. The file stores no edge list, totals, dead lists or barrel hash
(`src/arch/arch-graph-derived.ts` derives them from the nodes), so two PRs that each add a
component touch disjoint blocks and merge in either order.

CI runs `arch:check` (inside `verify:unit`). It does not run `catalog`, `arch:graph`,
`review`, `audit:stories` or `contrast:baseline`. `size` and `check:cycles` have no root script or Turbo task; CI calls them with
`pnpm --filter`.

## Coverage thresholds

Set in `packages/ui/vitest.config.ts` under `coverage.thresholds`: 80% statements, branches, functions
and lines, over `src/components/**` (stories, tests and `index.ts` excluded). Set a threshold from measured
coverage (`pnpm exec vitest run --coverage` in `packages/ui`), not from a target, and raise it as coverage
grows.

## API reports

`pnpm api:check` (in `verify:unit`, after the build) runs API Extractor on each built entry's d.ts and
fails when `packages/ui/api/<entry>.api.md` differs or is missing. After changing an export, run
`pnpm --filter @titan-design/react-ui api:update` and commit the reports.

## Bundle budget

`pnpm --filter @titan-design/react-ui size` runs `size-limit` against `packages/ui/.size-limit.json`,
after a build. Each entry is a brotli size limit for one built file: the ESM entries `index`, `bodymap`,
`pages`, `theme`, `theme/tokens`, `theme/tokens-css`, and `tokens.css`.

| Rule                                                                  |
| --------------------------------------------------------------------- |
| A limit is the measured size plus 5%, rounded up to the next whole kB |
| A PR that shrinks an entry by more than 10% lowers its limit          |
| A PR that raises a limit states why in its body                       |

## Releases

Each package publishes from CI on its own tag, with npm OIDC provenance. Never run `npm publish`
locally once a package has a Trusted Publisher, and push the release commit to `main` before the tag.

| Tag                | Workflow                    | Publishes                     | Version check                                                            |
| ------------------ | --------------------------- | ----------------------------- | ------------------------------------------------------------------------ |
| `v*`               | `publish.yml`               | `@titan-design/react-ui`      | tag minus `v` equals `packages/ui/package.json`                          |
| `review-schema-v*` | `publish-review-schema.yml` | `@titan-design/review-schema` | tag minus `review-schema-v` equals `packages/review-schema/package.json` |

A tag filter matches the whole tag name, so `v*` never matches `review-schema-v0.1.0` and
`review-schema-v*` never matches `v1.2.3`: one tag publishes one package. Release a new
review-schema version by bumping `packages/review-schema/package.json` on `main`, then
`git tag review-schema-v<version> <sha> && git push origin review-schema-v<version>`.

### A react-ui version is on npm but has no GitHub release

`publish.yml` creates the GitHub release only after the `publish` job passes. If the
`Verify npm serves the version` step fails after a real publish, the release is skipped. Do not
rerun the `publish` job: npm rejects a version it already has. Create the release by hand.

1. Confirm npm serves the version: `npm view @titan-design/react-ui@<version> version`. If it
   prints nothing or errors, stop: the version may not be published.
2. Create the release from the existing tag:
   `gh release create v<version> --repo hjewkes/titan-design --verify-tag --generate-notes`.
   Add `--prerelease` when the version contains `-alpha`, `-beta` or `-rc`.
