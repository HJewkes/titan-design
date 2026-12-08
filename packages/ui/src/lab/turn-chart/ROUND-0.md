# TurnChart, round 0 (TD-1203)

`status:lab`. An exploration for the owner to react to, not a component. Nothing here is exported,
and no token, barrel or API report changes.

The chart: a line with nested interval bands that zooms between periods, then turns in 3D into a
single-reading bar. Two series share one chart and end as two stacked bars. The motion and the
geometry come from the owner's chart-turn prototype, which lives outside this repo; its measured
timing and geometry are kept. Decided before this round and not reopened: the turn rewinds when
going back (no cross-fade), and two series end as stacked bars.

## 1. What the data means

Each series is a run of readings over time. A reading has a value (or none, for a projection) and
an interval around it: an outer interval (`low` to `high`), and optionally a nested inner one
(`innerLow` to `innerHigh`, for example 50% inside 90%). The history view is the readings against
their intervals for one period ending at the focus reading, by default the newest. The single
view is the focus reading alone: its interval laid out as a bar, the value as a marker on it. The
turn is the history's cut end becoming that bar. Nothing in the data is domain-specific; the first
likely page is a bodyweight trend (estimate with its interval), but the chart knows only numbers.

## 2. Considered existing

| Nearest                                                  | Verdict                                          | Why                                                                                                                                                                                                                                                                                                             |
| -------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui/charts/line-chart` (`LineChart`)                     | **Not suitable as a mode; share the band model** | See section 3.                                                                                                                                                                                                                                                                                                  |
| `custom/Workout/ZoneTrack` (the bodyweight card's track) | **The target look of the single view**           | The single view is the same object: a pill track, the interval as a band on it, a marker at the reading. The lab slice uses ZoneTrack's track token (`border-prominent`) and its band hue. It cannot be the component that draws it, because the bar must be the turned slab's own face, drawn in the same SVG. |
| `custom/Workout/GoalTrajectoryChart`                     | **Prior art for the band and palette**           | Its band is `brand-secondary` washed; its palette resolves from the nearest `Surface` and shades with `scrim-default`. The lab follows that, not the prototype's custom properties.                                                                                                                             |

`ui/charts/kit` is reused, not rebuilt (section 6).

## 3. A separate chart or a mode of LineChart

**Recommendation: a separate chart, `ui/charts/turn-chart/`, that shares its band geometry and
band palette with LineChart's area bands (TD-1000) through the kit.**

|                                     | Shared                                                                                   | Duplicated if separate                                                                                                          | Risk as a LineChart mode                                                                                                                                                                                           | Risk as a separate chart                                                                                          |
| ----------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Flat band and line                  | The interval band (nested zones, monotone edges), the series palette, dots, value domain | Nothing, if the band model moves to the kit when TD-1000 lands (the kit's own rule: move a helper when a second chart needs it) | Low                                                                                                                                                                                                                | The two band looks drift. Pinned by sharing one band palette function and a test that both resolve the same fills |
| Time axis                           | Calendar ticks and `thinLabels`                                                          | Nothing                                                                                                                         | Medium: LineChart's x scale is the data's extent with gutters; this one is anchored on the focus reading with a fixed inset and moves every frame                                                                  | None                                                                                                              |
| Interaction                         | Nothing                                                                                  |                                                                                                                                 | **High.** LineChart's arrow keys step through points with `aria-activedescendant` (API note, Accessibility). This chart's arrow keys step through views. One tab stop cannot mean both                             | None                                                                                                              |
| State                               | Nothing                                                                                  |                                                                                                                                 | High: LineChart is data in, picture out, with no zoom, pan or brush in v1 (API note, Controlled versus uncontrolled). This chart is a controlled `view` with motion                                                | None                                                                                                              |
| Rendering                           | Nothing                                                                                  |                                                                                                                                 | High: every LineChart path is a d3-shape string. The turn transforms Bézier control points through a 3D pose every frame, splits curves at the cut, and draws walls, faces and fades that LineChart has no use for | None                                                                                                              |
| Bundle                              |                                                                                          |                                                                                                                                 | `line-chart` is a subpath export kept out of the root barrel for size (TD-1087); the turn would add about 13 kB gzip to every LineChart page                                                                       | None                                                                                                              |
| Facets, legend, end labels, readout |                                                                                          |                                                                                                                                 | LineChart has all four; the turn chart has none of them in the history view                                                                                                                                        | None                                                                                                              |

The overlap is real but sits in the flat picture only: band, line, dots, palette, ticks. Those are
model functions, and the kit is where model functions are shared. Everything that makes this
chart what it is (the view state, the motion, the projection, the slice, the keyboard model) would
be a second component living inside LineChart's props.

What TD-1000 should know now: if its band is built as cubic pieces (d3-shape's `curveMonotoneX`
can draw into a recording context and give the control points), this chart can take the same
band without reparsing strings. The prototype's own monotone curve is Fritsch-Carlson, which
differs from d3's `curveMonotoneX` by a fraction of a pixel; one of the two should give way, and
the lab keeps the prototype's for the geometry check (section 9).

## 4. Props sketch

27 props in the prototype; 6 that most pages set here. Names follow `docs/component-development.md`
and LineChart's API note (`series`, `points`, `x`, `y`, `label`, `metricLabel`, `width`, `height`,
`animate`, `isLoading`, `emptyState`, `summarize`).

```ts
interface IntervalPoint {
  x: number | Date
  y: number | null // null: no reading, band only (a projection)
  low: number
  high: number
  innerLow?: number // both or neither, on every point, for the nested zones
  innerHigh?: number
}

interface TurnSeries {
  id: string
  label: string // read out, and named beside its bar when there are several
  points: IntervalPoint[]
  color?: ColorToken // default: brand-secondary for one series, the categorical palette for several
}

interface TurnPeriod {
  id: string // '3m' | '1y' | 'all', the page's own
  label: string // read out; the page draws its own period control
  span: number | 'all' // in ms; 'all' runs from the first reading to the focus
}

type TurnView = string // a period id, or 'reading' for the single view

interface TurnChartProps extends ViewProps {
  series: TurnSeries[]
  periods: TurnPeriod[] // longest last; the keyboard steps through them, then to 'reading'
  view?: TurnView // controlled: view + onViewChange
  defaultView?: TurnView // uncontrolled
  onViewChange?: (view: TurnView) => void
  width: number
  metricLabel: string
  // Optional
  height?: number // history height; the single view's height follows from its rows
  focus?: number | Date // pin the single view to a reading; default the newest
  maxGap?: number // break the band and line across a longer gap
  formatY?: (y: number) => string
  formatX?: (x: number, periodId: string) => string
  summarize?: (series: TurnSeries[], view: TurnView) => string
  animate?: boolean // false: every change cuts, for visual baselines
  onTurnEnd?: (view: TurnView) => void // the chart came to rest on a view
  isLoading?: boolean
  emptyState?: ReactNode
}
```

- **Dropped from the real API:** `speed`, `progress` and `onTurnChange` (demo tools; the lab keeps
  `progress` for stills and calls it a tool), `draggable` (always on with `onViewChange`),
  `motion` (`animate` plus the system setting cover it), `tickStep` and `minTickGap` (calendar
  ticks, section 6), `formatTime` (the summary uses `formatX`), `showSliceLabels`,
  `noReadingText` and `noIntervalText` (microcopy lives in the chart, `docs/microcopy.md`),
  `className` and `style` come with `ViewProps`.
- **Folded:** `historyHeight` is `height`. `sliceHeight`, `barThickness` and `sliceRowGap` are
  design constants, not props, until a page needs one. `sliceDomain` stays out until two charts
  must share a single-view scale.
- **`'reading'`, not `'slice'`:** the view's name is what the reader sees.
- **Value comparison kept:** `series`, `periods` and `focus` are compared by content, so a page
  that writes them inline or refetches needs no `useMemo` (section 11 of the prototype's notes).

## 5. Long periods: years of daily readings

The prototype draws every reading in view: 2,000 in view cost 8.6 ms of script a frame at 1x and
are unusable at 6x. The proposal, built in the lab:

- **Bins by period.** When the scene is prepared, readings are grouped into time bins sized so a
  bin is about 2 px wide at that period's scale (a power-of-two multiple of the typical gap, so
  bins nest). A bin keeps its outer envelope (lowest `low`, highest `high`), the mean of its inner
  bounds, and the mean of its readings.
- **Trend and band only when crowded.** Each frame takes the coarsest level whose bins are at most
  2 px wide at the current zoom and pose. Below one reading per 3 px the line is the bin means (a
  trend) and no dots are drawn.
- **Dots return as you zoom in.** Dot opacity follows the px gap between readings, fading in from
  3 px to 6 px, so going from All to 1Y to 3M brings them back during the zoom spring, not at a
  threshold.
- **Readings outside their interval stay visible** at every level: a bin that holds one keeps it
  as a ring, so a spike is never averaged away.
- **The cut and the single view always use the raw readings.** Bins only stand in for what is
  smaller than a pixel.

Measured cost is in section 10.

## 6. What comes from the kit, and what stays its own

| From the kit or the library                                                                                                                                                                                                                                                          | Stays its own                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `thinLabels` for the time labels (keeps the first and the focus)                                                                                                                                                                                                                     | The focus-anchored x scale: three lines, interpolated between periods every frame; a d3 scale per frame adds nothing                                                                                 |
| Calendar tick times from `d3-scale`'s time scale (months for 3M, quarters for 1Y, years for All), replacing `tickStep`                                                                                                                                                               | The monotone curve with split-at-x and evaluate-at-x (d3 has neither; see section 3 on matching TD-1000)                                                                                             |
| `chartText.tick` for the time labels' face, size and colour                                                                                                                                                                                                                          | The slab projection, the pose, the timeline and every measured number                                                                                                                                |
| `usePrefersReducedMotion` from `src/hooks`                                                                                                                                                                                                                                           | The zoom spring and the turn driver (`useTurnMotion`)                                                                                                                                                |
| `resolveColor`, `useSurface`, `compositeOver` from the theme                                                                                                                                                                                                                         | The value domain: the prototype pads 8% of the range; `linearDomain` pads in px. Kept at 8% in the lab so the geometry check holds; production should take `linearDomain` and accept the small shift |
| `seededRandom` for the fixtures                                                                                                                                                                                                                                                      |                                                                                                                                                                                                      |
| The entrance: not used. Its line draws left to right on mount; this chart's line retracts newest-ward during the turn, and drawing it the other way on mount reads as the turn played backwards. Recommended: the band and line fade in over `CHART_ENTRANCE.fade` and nothing draws |                                                                                                                                                                                                      |

## 7. Colour

All from existing tokens; no colour, hue or primitive is added. Values are resolved at render from
the nearest `Surface`, as GoalTrajectoryChart does.

| Mark                                   | One series                                                                                                   | Two series                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| Outer zones (low and high, the 90%)    | `brand-secondary-muted`                                                                                      | Series hue (`dataviz-categorical-0`, `-1`) at 0.30 |
| Inner zone (the 50%), or the only zone | `brand-secondary-strong`                                                                                     | Series hue at 0.50                                 |
| Band edges while flat                  | none                                                                                                         | Series hue, 1 px                                   |
| Line and dots                          | `text-primary`                                                                                               | Series hue                                         |
| Reading outside its interval           | ring: `text-primary` on the plane                                                                            | ring in the series hue                             |
| Focus marker                           | ring in the series hue, plate the plane, core `text-primary`                                                 | same, per series                                   |
| Slab shading (front, walls, end, face) | `scrim-default`, scaled by its own alpha                                                                     | same                                               |
| Track either side of the bar           | `border-prominent` (ZoneTrack's track)                                                                       | same                                               |
| Time labels                            | `chartText.tick` (`text-tertiary`), the focus label `text-primary`                                           | same                                               |
| Single-view numbers                    | bounds `text-secondary`, reading `text-primary`, names in the series hue's `text-*` partner where one exists | same                                               |

- **Why washes, not three hues.** The prototype's three greens (bright low, dark high) came from the
  recording's artwork. A nested interval is symmetric: the outer zones mean the same thing either
  side, so they share a weight, and the inner zone is stronger. The wash rungs are the library's
  weight ramp for exactly this. The faithful three-tone look is shown beside it for comparison.
- **Why `brand-secondary` for one series.** It is the bodyweight card's band and the goal chart's
  band: the single view lands on what the goals page already shows.
- **Opaque slabs.** A slab must not show its own walls through its front, so each wash is
  composited over the plane (`compositeOver`) into an opaque fill of the same appearance. That is
  the wash's own colour on that plane, not a new one.
- **Problems found, left for the owner** are listed in section 10 with their measurements.

## 8. React Native

Everything in the lab renders through `react-native-svg` (`Svg`, `G`, `Path`, `Rect`, `Circle`,
`Text`, `Defs`, `LinearGradient`, `ClipPath`), which titan already resolves for web. All of the
prototype's marks have a react-native-svg equivalent, including the gradient fade along the slab
(`gradientUnits="userSpaceOnUse"`), the clipped rounded face, and the face's `matrix()` transform.

What does not carry over, and what replaces it:

| Prototype (DOM)                                     | Native                                                                |
| --------------------------------------------------- | --------------------------------------------------------------------- |
| CSS custom properties for colour                    | Resolved hex from tokens (done in the lab)                            |
| `calc()` group opacity                              | A number from the frame (done)                                        |
| CSS keyframe fade for reduced motion                | `Animated` opacity on the wrapper                                     |
| Pointer events and `setPointerCapture` for the drag | `PanResponder` or Gesture Handler                                     |
| Arrow keys, Home, End                               | `accessibilityRole="adjustable"` with increment and decrement actions |
| `aria-live` region                                  | `AccessibilityInfo.announceForAccessibility` on a settled view        |
| `useElementWidth`                                   | `width` prop, as every titan chart                                    |

Per-frame cost on native is the open risk. Every frame re-renders about 20 to 40 SVG elements
through React, then each changed `d` string is parsed again on the native side. The web cost of
the same tree through react-native-svg is measured in section 10; native was not measured, as
there is no device here. If it is too slow, the geometry module is pure arithmetic and can run in a
Reanimated worklet driving `animatedProps` on the paths, which skips React for the frame.

## 9. Fixtures and states

Synthetic only: the repo is public. `turn-chart-fixtures.ts` builds every series with
`seededRandom`; none comes from anyone's real readings.

| Fixture                                              | Shows                                   |
| ---------------------------------------------------- | --------------------------------------- |
| One series, nested bands, 60 days                    | The default; the prototype's demo shape |
| Two series, crossing                                 | Shared axes, two bars                   |
| Bodyweight-shaped, 2,000 daily readings, 3M, 1Y, All | Long periods (section 5)                |
| One reading                                          | Turns into its bar                      |
| Empty                                                | Placeholder                             |
| Projection (no readings after the focus)             | Band only past the focus                |

States: **loading** is a `Skeleton` of the history size. **Empty** is a placeholder of the same
size with a sentence label, as LineChart. **Error** does not apply: the page shows `Alert`.
**Disabled** does not apply to a picture; the view stays readable.

## 10. Measurements and problems

Filled in from the lab's own runs; see `MEASUREMENTS.md` beside this note.

## Accessibility (API note)

No APG widget fits a chart that changes view. The root is one tab stop, a group named
`"<metricLabel>. <summary>"`; the SVG is hidden; Left, Right, Up, Down step through the periods and
the single view, Home is the longest period and End the single view; a polite live region repeats
the summary when the view settles. Controlled state is `view`, `defaultView`, `onViewChange`. No
slots beyond `emptyState` and `summarize`: the canvas is one picture painted from geometry.
Logic lives in pure modules (model, scene, frame) tested without React; React only paints.
