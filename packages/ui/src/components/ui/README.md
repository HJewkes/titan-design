# `ui/*` — the generic primitive family

The domain-free tier: components of any size, atom to organism, that know nothing about workouts,
sessions or initiatives. `ui/*` may import `theme`, `utils`, `hooks`, `icons` and `ui/*` siblings,
and never `custom/*` or `shell/*`. Placement rule: `docs/component-development.md`, Placement.

This README is the **index**. It maps each primitive's dependencies
(**composes ↓**) and its consumers (**used-by ↑**) so the tree navigates in both
directions and a hand-rolled element that should have reached for an existing
primitive is visible. Storybook mirrors it under
`Components/Atoms|Molecules|Organisms/…`; each primitive's autodocs page repeats
its Composes links.

Counts below are generated, not hand-kept: they come from
[`src/arch/arch-graph.json`](../../arch/arch-graph.json) (regenerate with
`pnpm arch:graph`, which `arch-graph.freshness.test.ts` keeps honest). **In-repo**
is in-library consumers; **external** is import sites in the three checkouts the
graph scans (voltras mobile, voltras-mcp, codewatch dashboard). It is a floor,
not a census: `docs/audits/2026-09-08-critique-addenda.md` §D1 found seven
downstream checkouts, and audiobook/frontend — the one that tracks HEAD — is not
among the three.

## The one rule this family exists to enforce

A primitive here is the _only_ implementation of its shape. When a family needs
a rule, a pill, a dot or a plane, it composes `ui/*` — it does not draw one. The
audit that produced this file found four container primitives competing and
twelve pill-shaped components; roadmap decisions 1, 3, 4, 5, 10 and 11 collapsed
them, and the survivors are marked as presets below.

## Dependency map

| Component         | Tier     | Composes ↓                                | Used-by ↑ (in-repo)                                                                                                                                               | In-repo | External |
| ----------------- | -------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | -------- |
| `alert`           | atom     | —                                         | — (app-facing leaf)                                                                                                                                               | 0       | 6        |
| `animated-number` | atom     | Typography                                | —                                                                                                                                                                 | 0       | 0        |
| `autocomplete`    | molecule | Surface                                   | —                                                                                                                                                                 | 0       | 0        |
| `avatar`          | atom     | —                                         | —                                                                                                                                                                 | 0       | 0        |
| `badge`           | molecule | Pill, Indicator                           | BodyMapDetailPanel, MesoCard, ReadinessCheck                                                                                                                      | 3       | 3        |
| `bar-list`        | molecule | Typography, Skeleton, EmptyState, Tooltip | —                                                                                                                                                                 | 0       | 0        |
| `breadcrumbs`     | atom     | —                                         | —                                                                                                                                                                 | 0       | 0        |
| `button`          | atom     | —                                         | examples                                                                                                                                                          | 1       | 17       |
| `carousel`        | molecule | Button                                    | — (planned: #/goals phone sections, VW-467)                                                                                                                       | 0       | 0        |
| `card`            | molecule | Surface, Metric                           | CoChangeChip, FileActivityDetail, FileHistoryExplorer, InitiativeCard, MesoCard, MesoStatusCard, PortfolioOverview, ReadinessCheck, SessionDetail, WorkoutCard    | 10      | 74       |
| `chapter-card`    | molecule | Surface, Eyebrow, Typography              | —                                                                                                                                                                 | 0       | 0        |
| `checkbox`        | atom     | —                                         | examples                                                                                                                                                          | 1       | 0        |
| `chip`            | molecule | Pill, Typography                          | FacetBar                                                                                                                                                          | 1       | 0        |
| `chip-group`      | molecule | Chip, Skeleton                            | —                                                                                                                                                                 | 0       | 0        |
| `collapse`        | atom     | —                                         | SessionDetail                                                                                                                                                     | 1       | 0        |
| `data-row`        | atom     | —                                         | FileActivityDetail, VolumeLandmarkBar                                                                                                                             | 2       | 2        |
| `divider`         | atom     | —                                         | FileHistoryExplorer, OpenLoops, SessionDetail, SessionList, TopBar                                                                                                | 5       | 2        |
| `date-time`       | molecule | Typography                                | FileActivityDetail, InitiativeHeader, SessionDetail, SessionListItem, TaskRow, DateSeparator, RevealRow, coach-cards, ScheduleTiles, TopBar                       | 10      | 0        |
| `dependency-graph` | organism | NetworkGraph, Typography | — | 0 | 0 |
| `drawer`          | molecule | Surface                                   | PrHistoryModal                                                                                                                                                    | 1       | 6        |
| `empty-state`     | molecule | —                                         | EmptyLiveView (lab)                                                                                                                                               | 1       | 11       |
| `file-path-label` | atom     | Typography                                | CoChangeChip, FileActivityDetail, FileActivityRow                                                                                                                 | 1       | 0        |
| `eyebrow`         | molecule | Typography                                | FileActivityDetail, FileHistoryExplorer, InitiativeBrief, OpenLoops, PortfolioOverview, SessionList, TaskTable                                                    | 8       | 0        |
| `facet-bar`       | molecule | Chip, Eyebrow                             | —                                                                                                                                                                 | 0       | 0        |
| `form-field`      | atom     | —                                         | examples                                                                                                                                                          | 1       | 0        |
| `gauge`           | atom     | EmptyState                                | — (app-facing leaf)                                                                                                                                               | 0       | 1        |
| `highlight-text`  | atom     | Typography                                | —                                                                                                                                                                 | 0       | 0        |
| `icon-box`        | atom     | —                                         | —                                                                                                                                                                 | 0       | 0        |
| `indicator`       | atom     | —                                         | Badge, DeviceRow, SessionStatePill, SeverityLabel                                                                                                                 | 6       | 0        |
| `input`           | atom     | —                                         | examples                                                                                                                                                          | 1       | 1        |
| `kbd`             | atom     | Typography                                | —                                                                                                                                                                 | 0       | 0        |
| `link`            | atom     | —                                         | —                                                                                                                                                                 | 0       | 0        |
| `list-item`       | atom     | —                                         | — (app-facing leaf)                                                                                                                                               | 0       | 9        |
| `media-thumb`     | molecule | Skeleton, Icons                           | — (planned: video cards, TD-988)                                                                                                                                  | 0       | 0        |
| `menu`            | molecule | Surface                                   | —                                                                                                                                                                 | 0       | 0        |
| `metric`          | molecule | —                                         | PortfolioOverview, wholeBodyCardParts, goalCarousel-fixture, GoalTrajectoryWeekTips (shim)                                                                        | 4       | 14       |
| `modal`           | molecule | Surface                                   | —                                                                                                                                                                 | 0       | 0        |
| `motion`          | molecule | —                                         | —                                                                                                                                                                 | 0       | 0        |
| `network-graph`   | organism | Tooltip, Typography, Skeleton, EmptyState | —                                                                                                                                                                 | 0       | 0        |
| `number-stepper`  | molecule | Button                                    | — (planned: phone app screens, VW-1302)                                                                                                                           | 0       | 0        |
| `page`            | molecule | Typography                                | — (app-facing leaf)                                                                                                                                               | 0       | 0        |
| `pill`            | atom     | —                                         | Badge, Chip, CoChangeChip, FileActivityDetail, InitiativeCard, InitiativeHeader, MuscleGroupChip, OpenLoops, SessionDetail, StatusPill, TaskRow                   | 11      | 1        |
| `popover`         | molecule | Surface                                   | DeviceMenu                                                                                                                                                        | 1       | 0        |
| `progress`        | atom     | —                                         | CircularTimer                                                                                                                                                     | 1       | 2        |
| `radio`           | atom     | —                                         | examples                                                                                                                                                          | 1       | 2        |
| `scatter`         | atom     | EmptyState                                | — (app-facing leaf)                                                                                                                                               | 0       | 1        |
| `schema-card`     | organism | Surface, Typography, Skeleton, EmptyState | —                                                                                                                                                                 | 0       | 0        |
| `schema-form`     | organism | Input, Select, Checkbox, Button           | — (planned: console beat editor, TD-1031)                                                                                                                         | 0       | 0        |
| `section`         | atom     | —                                         | — (app-facing leaf)                                                                                                                                               | 0       | 10       |
| `select`          | molecule | Surface                                   | examples                                                                                                                                                          | 2       | 1        |
| `shelf`           | molecule | Button, Surface                           | — (planned: video shelves, TD-990)                                                                                                                                | 0       | 0        |
| `skeleton`        | atom     | —                                         | —                                                                                                                                                                 | 0       | 0        |
| `spark-bars`      | atom     | —                                         | FileActivityGrowthWell, FileActivityRow                                                                                                                           | 2       | 0        |
| `spinner`         | atom     | —                                         | — (app-facing leaf)                                                                                                                                               | 0       | 2        |
| `stack`           | atom     | —                                         | MetricTiles, ScheduleTiles                                                                                                                                        | 2       | 27       |
| `stat-card`       | molecule | Card, Typography                          | BodyweightGoalCard, SessionsGoalCard                                                                                                                              | 2       | 0        |
| `status-glyph`    | atom     | Icons                                     | —                                                                                                                                                                 | 0       | 0        |
| `surface`         | atom     | —                                         | Autocomplete, Card, DashboardShell, Drawer, LiveFatigueCard, Menu, Modal, Popover, Select, SessionHeader, SessionRail, Toast, ToolbarButton, Tooltip     | 15      | 29       |
| `switch`          | atom     | —                                         | —                                                                                                                                                                 | 0       | 0        |
| `table`           | organism | Tooltip                                   | TaskRow, TaskTable                                                                                                                                                | 2       | 8        |
| `tabs`            | atom     | —                                         | —                                                                                                                                                                 | 0       | 0        |
| `tile`            | atom     | Card                                      | FileActivityDetail, FileHistoryExplorer, MetricTiles, ScheduleTiles — **deprecated**, use `CardStat`                                                              | 4       | 0        |
| `timeline`        | organism | Typography, Skeleton, EmptyState          | —                                                                                                                                                                 | 0       | 0        |
| `toast`           | molecule | Surface                                   | —                                                                                                                                                                 | 0       | 0        |
| `toolbar-button`  | molecule | Surface                                   | —                                                                                                                                                                 | 0       | 0        |
| `tooltip`         | molecule | Surface                                   | BarList, FatigueLights, GoalMilestoneWeekStrip, GoalPriorityIcon, GoalTrajectoryChart, PrimaryGoalCard, SessionDetail, SessionListItem, Table, TaskRow, ZoneTrack | 8       | 1        |
| `treemap`         | atom     | EmptyState                                | — (stories only: DatavizLightPalette, ProposedTokensVW82)                                                                                                         | 0       | 0        |
| `typography`      | atom     | —                                         | Every family — 49 in-repo call sites across `custom/`, `shell/` and `lab/`                                                                                        | 49      | 11       |

Two roots carry the family: **`surface`** (15 in-repo consumers — every floating
and raised plane) and **`pill`** (11 — every pill-shaped label since decision 3).
Nothing else in `ui/*` is composed by more than six.

`trigger` (`TriggerSurface`) has no row. It is an internal helper, not exported
from the barrel and without a story, that `Menu`, `Popover` and `Tooltip` use to
hand interaction to a composed child instead of nesting a second `Pressable`.

`typography` keeps the story title `Foundations/Typography` rather than moving under
`Components/`. It is a foundation in the six-group taxonomy (`docs/component-development.md`, Storybook
Pattern), and seven in-repo autodocs links already point at `foundations-typography--docs`.
`eyebrow` was already titled `Components/Molecules/Eyebrow` before the move.

## Reuse audit — where `ui/*` still hand-rolls

| Leaf                                                     | Should compose                    | Status                                                                                                                                                                             |
| -------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text runs (79 raw `<Text>` in 27 files)                  | `Typography`                      | **Unblocked** (#277), not yet done. Migration M2 moved `Typography` into `ui/typography`, so the import is legal now; the 79 runs are still hand-styled.                           |
| Pill-shaped labels                                       | `Pill`                            | **Closed** (#172). `Badge` and `Chip` now render `<Pill>`; the six folded-in variants are in `DEPRECATIONS.md`.                                                                    |
| Status dots                                              | `Indicator`                       | **Closed** for `ui/*`. `StatusDot` (Workout) is deprecated toward `Indicator` (decision 10).                                                                                       |
| Raised / floating planes                                 | `Surface` (`raise` / `elevation`) | **Closed** (#166, #173). Eleven molecules compose `Surface` rather than setting `bg-surface-*` themselves.                                                                         |
| Rules and separators (20 `border-hairline*` in 12 files) | `Divider`                         | **Partly open.** Decision 4 allows `border-hairline` only on Card `outline`/`subtle`, Table rules and input borders — `Select`, `Radio`, `Drawer` and `Tabs` still draw their own. |
| Tooltip-with-a-label lockup                              | `Tooltip` + your own label        | **Closed** by deletion. The help-tip lockup is gone (decision 5); see the Tooltip `HelpBesideLabel` story.                                                                                                 |

## Watch list

- **`Typography` can be composed here now.** Migration M2 (#277) moved it to
  `ui/typography` and `Eyebrow` to `ui/eyebrow`, so the tier order no longer forbids
  the import. The 79 raw `<Text>` runs above are unblocked, not fixed — converting
  them is its own task.
- **Thirteen primitives read as dead** — `autocomplete`, `avatar`, `breadcrumbs`,
  `chip`, `icon-box`, `link`, `menu`, `modal`, `skeleton`, `switch`,
  `tabs`, `toast`, `toolbar-button`. That is not automatically a delete: the graph
  sees three of seven downstream checkouts, and `Chip` in particular has a known
  consumer (audiobook/frontend, §D1) the graph cannot see. Settle per component
  under roadmap E6.4, not by reading this table.
- **`modal` and `menu` read dead while `drawer` and `popover` do not.** The
  overlay set is mid-migration onto the floating lift (E1); recheck after the
  trigger work lands rather than treating the split as a decision.

## Maturity

Status tags on these stories are derived, not chosen — the rule is in
[`MATURITY.md`](../../../MATURITY.md). Membership in the dependency map above is
one of its three inputs, so **adding a primitive here without adding its row
leaves it `status:candidate`**.
