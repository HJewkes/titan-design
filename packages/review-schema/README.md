# @titan-design/review-schema

The zod schemas for titan-review rounds and the feedback a round returns. The package is
**zod-only**: `zod` (v4) is its one peer dependency and it has no runtime dependencies of its own.
`@titan-design/review-harness` serves rounds against these schemas; anything else that writes or
reads a round imports them from here instead of copying them.

## Schema ids

| Constant                    | Value                      | Meaning                                                                 |
| --------------------------- | -------------------------- | ----------------------------------------------------------------------- |
| `MANIFEST_SCHEMA_ID`        | `titan-review/round@2`     | The round contract. `RoundSchema` accepts only this id.                 |
| `LEGACY_MANIFEST_SCHEMA_ID` | `titan-review/round@1`     | A round written before the contract. `ManifestSchema` still reads it.   |
| `FEEDBACK_SCHEMA_ID`        | `titan-review/feedback@1`  | The submission a round returns, validated by `FeedbackSchema`.          |
| `LOCKS_SCHEMA_ID`           | `titan-locks/1`            | The decision-lock registry, validated by `LocksSchema`.                 |
| `STORYBOOK_BUILD_SCHEMA_ID` | `titan-review/storybook@1` | A round's Storybook build sidecar, validated by `StorybookBuildSchema`. |

## Exports

- `RoundSchema`: the round@2 contract (sections with `deciding`, `changed` and `context`, a strip
  kind on each section with frames, `signsOff` on each pick-one, a loopback `storybookUrl`).
- `ManifestSchema`: any round the review page can render, round@1 included.
- `FeedbackSchema`, `RecommendationSchema`, and the section, variant, question and contrast schemas
  they compose.
- `SHIP_OPTIONS`, the only options a merge-bound question may offer.
- `TOPIC_PREFIXES`, the prefixes a question's optional `topics` keys take (`ask:`, `component:`,
  `token:`, `topic:`), and `StackedOnSchema`, the optional manifest `stackedOn` naming the base PR
  `{ repo, pr, headSha }` a stacked round renders beneath its own.
- A question's optional `touches` (`QuestionTouchesSchema`: `{ tokens: [{ name, mode? }],
components?, axis? }`): what a question with no PR diff would decide, which a round builder
  checks against the lock registry (`lockConflicts`). A question on a PR page needs none.
- A question's optional `frames`: the variant keys it asks about, all in its own section. A
  renderer places those frames directly above the question; a frame sits above one question.
- A pick question's optional decision packet (`packet.ts`), every key an option's text:
  - `optionDetails`: `{ [option]: { detail, weakPoint?, after? } }`, markdown. An option's
    pros, cons and consequence; a page shows them without revealing the recommendation.
  - `evidence`: measured tables, `{ caption, columns: [{ label, option? }], rows: [{ label,
cells }], note? }[]`. The first column heads the row labels; each row has one cell per later
    column, a cell being text or `{ text, tone: 'pass' | 'fail' | 'neutral', span? }`. A column's
    `option` lets a page mark the recommended and picked columns.
  - `compare`: an option × scenario viewer, `{ views: [{ id, label }], cells: { [option]:
{ [viewId]: variantKey } }, shown? }`. Every row fills every view, each cell is one of the
    question's `frames` used once, and the compared frames share one source. `shown` lists the
    options open at first; choose it by evidence, not by the recommendation. `compare` is how a
    page sets alternates side by side; `variantUnit` and `alternate` are read only by lint.
  - `packetProblems(round)` returns what a packet names that is not its question's own;
    `RoundSchema` and `ManifestSchema` report it under `questions`.
- A recommendation's optional `weakPoint` (markdown) and `fallback` (an option other than the
  answer), hidden with the recommendation and echoed with it in feedback.
- The review kinds (all optional): a question's `decision` (`iterate`, `ship` or `decide`,
  `DECISION_KINDS`) and `outcomes` (option text to `accept`, `changes` or `neutral`,
  `OPTION_OUTCOMES`); the manifest's `prGroups` (`[{ pr, headSha, sectionIds }]`,
  `PrGroupSchema`); and a variant's `variantUnit` (shared by every view of one variant),
  `alternate` (the column it is compared in) and `change` (`changed`, `new`, `removed` or
  `unchanged`, `FRAME_CHANGES`).
- PR group context (all optional, read-only): `title`, `kind` (`PR_KINDS`), `description`,
  `task` (`{ id, title?, doneWhen? }`), `codewatch` and `files` (`{ path, status? }[]`); and a
  variant's `baseImage`, the same frame rendered from the PR's base.
- `implemented` on a pick-one (an option) or pick-many (a list): what the PR implements at its
  head. `shipBlocks(round, feedback)` returns `{ pr, blocked, blockers: { questionId, kind,
message }[] }[]`, one per PR group: blocked when an answer in the group has free text (`comment`,
  `text`, a frame comment, an option note) or picks other than `implemented`; an unanswered question does not
  block (owner item 166), and `unansweredQuestionIds` lists those, Ship aside. `pr` is `owner/name#n`; a group is its `prGroups` sections plus the questions whose
  `page` is that PR.
- A `prGroups` entry's optional `stackedOn` (`{ repo, pr, headSha }`) names the base that one group
  renders on, so two groups of one round can sit on different bases (`stackBase(group)` gives
  the base's `owner/name#n`). A group stacked on another group of the round ships after that
  holder: its `shipBlocks` status carries `shipsAfter`, and it is blocked (kind
  `holder-not-shipped`, naming the holder) while the holder's Ship is answered Don't ship or asks
  for a revision. An unanswered holder does not block, as an unanswered question does not.
- Audio (`audio.ts`): a variant's `audio` source with its `transcript` and optional `durationMs`
  (`isAudioVariant`), and the `blind-ab` question, `{ pairs: [{ id, transcript, takes: [{ engine,
src, durationMs? }, …] }], seed? }`. `blindAbOrder(seed, count)` is the balanced seeded A/B order,
  `blindAbKey(round, question)` lists the pairs as played (the key a page must never see), and
  `engineOf(key, pair, choice)` maps an answer's `pairs[].choice` back to its engine.
  `takesRecommendation(question)` is false for a text or blind-ab question.
- `lintRound(round)`, a pure check of a parsed round against the review-layout rules. It returns
  `{ rule, message }[]` (empty when the round passes; `LINT_RULES` lists the rules) and every
  round builder refuses a round with any problem.
- `LocksSchema` and `parseLocks(input)`: the `titan-locks/1` registry. A lock is keyed on the
  decision it implements, held by zero or more PRs at heads, and ordered by `after`; `dependents`
  wait on a lock by `stack-on` or `defer`. Parsing refuses an unknown lock id, an `after` cycle
  (`afterCycles` lists them), a repeated id and a decision row keyed by two locks.
- `lockConflicts(registry, plan)`: what a planned round or dispatch conflicts with in the
  registry. See _Lock conflicts_ below.
- The manifest's optional `supersedes`: the ids (1 to 50) of earlier rounds this one replaces. A
  round id is letters, digits, `_` and `-`, up to 64 characters; names inside a round (variant
  keys, question and section ids) stop at 32.
- `storyUrl(base, variant)`, the iframe URL of a story variant with its args and globals, and
  `urlParamProblems(manifest)`, the args, globals and scale candidates Storybook would silently
  strip from that URL (empty when none).
- `StorybookBuildSchema`: the `storybook/storybook.json` sidecar that the harness's
  `--storybook-build` writes, naming the built commit and every file by sha256. It checks the
  shape, not that a file's `path` is safe to write. Types `StorybookBuild` and
  `StorybookBuildFile`.
- `isLoopbackUrl(url)`, true only for an http(s) URL on `127.0.0.1`, `localhost` or `[::1]`.
- `manifestJsonSchema()` and `feedbackJsonSchema()`, the JSON Schema an author writes against.
- The inferred types: `ManifestInput`, `Manifest`, `Feedback`, `Recommendation`, `Question`,
  `Section`, `Variant` and the rest.

```ts
import { RoundSchema, MANIFEST_SCHEMA_ID, type ManifestInput } from '@titan-design/review-schema'

const round: ManifestInput = { schema: MANIFEST_SCHEMA_ID /* ... */ }
const result = RoundSchema.safeParse(round)
```

## Lock conflicts

`locksProblems` checks a registry against itself; `lockConflicts(registry, plan)` checks a plan
against a parsed registry. It is pure: the caller answers `contains(commit, ancestor)` (for
example with `git merge-base --is-ancestor`), so the function runs no git.

Every overlap reads a lock through `lockSurface(lock)` (its footprint and declared touches) and
matches tokens with `tokensMatch(a, b)`. A lock may name a token family (`*-subtle`,
`tint-{hue}-solid / on-tint-{hue}`), and a `ModeToken` with no `mode` stands for both modes. The
harness's `locks check` and `locks sync` import the same functions, so every check agrees on what a
lock covers.

| Kind               | Raised when                                                                                                                                                                                                    |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `superseded-state` | An item touches tokens of an open lock it does not hold, and its `base` lacks a holder head. Names every overlapping token.                                                                                    |
| `lock-order`       | Any open lock an item holds comes `after` an open lock that neither that item nor an earlier one holds.                                                                                                        |
| `re-ask`           | A question's touched tokens overlap a lock that is `open` or `merged`; a `released` lock decides nothing.                                                                                                      |
| `stale-ship`       | A PR's last Ship is not at its item's `head`; for a PR with no item, not at its previous Ship's head. At most one per PR. `lock` is the first lock the PR holds, or null; `ids` ends with every lock it holds. |

Each conflict is `{ kind, lock, ids, tokens, message }`; `ids` holds the PRs (`#n`), question ids,
lock ids and heads it names. An empty array means the plan is clear.

```ts
import { lockConflicts, parseLocks } from '@titan-design/review-schema'

const conflicts = lockConflicts(parseLocks(registryJson), {
  items: [{ pr: 102, head, base: head, touches: { tokens } }],
  questions: [],
  ships: [],
  contains: (commit, ancestor) => isAncestor(ancestor, commit),
})
```

## JSON Schema files

`schema/round.schema.json` and `schema/feedback.schema.json` ship with the package (import them as
`@titan-design/review-schema/schema/round.schema.json`). They are generated from `src/schema.ts`
by `pnpm --filter @titan-design/review-schema schema`, and a test fails if they drift.
