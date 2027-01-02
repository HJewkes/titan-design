/**
 * Pure geometry for {@link GoalTrajectoryChart} (VW-353 / goal-coach G6).
 *
 * The shapes mirror voltras-mcp's `goal-progress` read model so the SPA can pass
 * the payload straight through. Everything here is px maths over that payload:
 * no React, no colour, no theme.
 *
 * The one rule that shapes the whole file: a LOSS goal (bodyweight in a fat-loss
 * phase) arrives with `low` numerically GREATER than `high`, because `low` is the
 * committed edge and `high` the stretch edge, not the smaller and larger number.
 * Band geometry therefore orders in PIXEL space (`Math.min`/`Math.max` on y), so
 * a rising and a falling goal produce an identically well-formed polygon.
 */
import { area, curveMonotoneX, line } from 'd3-shape'
import { scaleLinear } from 'd3-scale'

/**
 * Read-model status vocabulary (plan §2d). The first seven are PACE: how the work is going
 * against the plan. `goal_met`, `beyond_goal` and `missed` are OUTCOMES: the read model saying the
 * target was reached, beaten (voltras-mcp VW-400), or not reached by the block's end. The UI prints
 * an outcome as told and does not compare the best reading with the committed value.
 */
export type GoalTrajectoryStatus =
  | 'on_track'
  | 'ahead'
  | 'behind'
  | 'tolerated'
  | 'deload_week'
  | 'calibrating'
  | 'stalled'
  | 'goal_met'
  | 'beyond_goal'
  | 'missed'

/** Which way "better" points. `down` is a loss goal (bodyweight, fat loss). */
export type GoalDirection = 'up' | 'down'

/** One week of the expected band. `low` is the committed edge, `high` the stretch edge. */
export interface GoalExpectedPoint {
  weekIndex: number
  low: number
  high: number
}

/**
 * One measured value. Carries `weekIndex`, or `ts` (YYYY-MM-DD) resolved against
 * week `startDate`s. A point that can be placed by neither is dropped.
 */
export interface GoalActualPoint {
  weekIndex?: number
  ts?: string
  value: number
  isPR?: boolean
  matched?: boolean
}

/** One planned week. `startDate` is only needed to place `ts`-dated actuals. */
export interface GoalTrajectoryWeek {
  index: number
  isDeload?: boolean
  startDate?: string
}

/**
 * The week the plan asks for next, and what it asks for. Drawn as a hollow dot
 * joined to the latest actual by a dashed segment: a claim, not a reading.
 */
export interface GoalNextTarget {
  weekIndex: number
  value: number
  /** Tooltip text, e.g. "next week: 105 x 8". The chart never derives it. */
  label: string
}

export interface NextTargetCoord extends GeometryPoint {
  weekIndex: number
  value: number
  /** Dashed run from the latest actual to the marker; empty when there is none. */
  leadPath: string
}

export interface GoalTrajectoryGeometryInput {
  expected: GoalExpectedPoint[]
  committed: number
  stretch: number
  actuals: GoalActualPoint[]
  weeks: GoalTrajectoryWeek[]
  mesoBoundaries?: number[]
  width: number
  height: number
  /** Most gridlines to draw; d3 picks round values and the step widens to stay under it. Default 5. */
  tickCount?: number
  /** Band edge interpolation. `monotone` smooths the edges the way the actual line is. */
  bandCurve?: BandCurve
  /** Rule label font size in px; the y-domain pads so those labels clear the plane. */
  labelFont?: number
  /** The next planned waypoint, drawn ahead of the actual line. */
  nextTarget?: GoalNextTarget
  /** Gutters around the plot. Defaults to {@link DEFAULT_PLOT_INSETS}, the axis-bearing chart's. */
  insets?: PlotInsets
  /** 1-based week the athlete is in; marked on the lead when it has no reading yet. */
  currentWeek?: number
}

/** The current week's hollow point on the dashed lead, in px and in the goal's unit. */
export interface CurrentWeekPoint extends GeometryPoint {
  weekIndex: number
  value: number
}

/** The plot's gutters for a chart with or without its y-axis value labels. */
export function trajectoryInsets(yAxisLabels: boolean): PlotInsets {
  return yAxisLabels ? DEFAULT_PLOT_INSETS : { ...DEFAULT_PLOT_INSETS, left: PLOT_RIGHT }
}

/** Gutters between the canvas edge and the plot, in px. */
export interface PlotInsets {
  left: number
  right: number
  top: number
  bottom: number
}

export type BandCurve = 'linear' | 'monotone'

export interface GeometryPoint {
  x: number
  y: number
}

export interface ActualCoord extends GeometryPoint {
  value: number
  weekIndex: number
  isPR: boolean
  matched: boolean
  index: number
}

export interface DeloadRect {
  weekIndex: number
  x: number
  width: number
}

export interface BoundaryRule {
  weekIndex: number
  x: number
}

export interface YTick {
  value: number
  y: number
}

export interface PlotRect {
  left: number
  right: number
  top: number
  bottom: number
}

export interface PlaneRect {
  x: number
  y: number
  width: number
  height: number
}

export interface GoalTrajectoryGeometry {
  hasBand: boolean
  hasActuals: boolean
  toX: (weekIndex: number) => number
  toY: (value: number) => number
  /** Width in px of one week's column on the x axis. */
  weekSpan: number
  /** Value range the plot spans, bottom edge to top edge. */
  domain: { min: number; max: number }
  /** Closed ring: top edge left→right, then bottom edge right→left. */
  bandPolygon: GeometryPoint[]
  /** SVG path for the band: straight edges, because the band is a plan. */
  bandPath: string
  /** Per-week band extents in px, for layered band treatments ({@link bandPathAt}). */
  bandSlices: BandSlice[]
  /**
   * The band is too thin to read as a fill anywhere, so its centre line carries
   * the ramp. True whenever committed and stretch coincide at every week.
   */
  bandIsDegenerate: boolean
  /** The band's centre line, drawn when {@link bandIsDegenerate}. */
  bandEdgePath: string
  /** SVG path for the actual line: monotone cubic, so it passes through every point. */
  linePath: string
  yTicks: YTick[]
  committedY: number
  stretchY: number
  actuals: ActualCoord[]
  /** The next planned waypoint in px, or null when the caller passed none. */
  nextTarget: NextTargetCoord | null
  /** The current week's point on the lead when it has no reading, else null ({@link currentWeekPoint}). */
  currentWeekPoint: CurrentWeekPoint | null
  prStars: ActualCoord[]
  deloadRects: DeloadRect[]
  boundaries: BoundaryRule[]
  plot: PlotRect
  /** The lowered plane behind the plot; it overhangs the plot top by PLANE_OVERHANG. */
  plane: PlaneRect
}

/** Left gutter for y-axis value labels. */
export const PLOT_LEFT = 34
export const PLOT_RIGHT = 12
export const PLOT_TOP = 14
/** Bottom gutter for the week-number axis. */
export const PLOT_BOTTOM = 20
/** How far the lowered plane rises above the plot top. */
export const PLANE_OVERHANG = 6
/** The y-domain floor rounds down to a multiple of this, in the goal's unit. */
export const VALUE_STEP = 5
/** Floor on the week inset: keeps the first and last dot and ring inside the rounded plane. */
export const WEEK_INSET = 8

/**
 * The air between two week cells, and therefore the air the outer two owe the
 * plane's edges. It lives here, with the axis maths, because the inset that
 * makes the rhythm even has to know it — a strip that only knew it itself would
 * leave the end cells half a gap from the edge.
 */
export const WEEK_COLUMN_GAP = 5

/**
 * Half a column plus half a gap, so every week's COLUMN — not just its dot —
 * sits whole inside the plot AND the outer cells stand the same distance off the
 * plane's edges as they do off each other.
 *
 * Round 5 insetted by half a column, which put n columns exactly edge to edge:
 * the end cells then had `gap / 2` of air outside them against `gap` between
 * them, and read as cut off (VW-385 round 6, measured — nothing was clipped; the
 * padding was uneven). Solving `first cell left = plot.left + gap` gives
 * `span = (w - gap) / n` and this inset. It cannot go below {@link WEEK_INSET},
 * which a block long enough to make a column narrower than a marker would do.
 */
export function weekInset(plotWidth: number, columns: number): number {
  const span = (plotWidth - WEEK_COLUMN_GAP) / Math.max(1, columns)
  return Math.max(WEEK_INSET, (span + WEEK_COLUMN_GAP) / 2)
}
export const DEFAULT_TICK_COUNT = 5
export const CHART_FONT = 11
/** Rule labels sit this far above their rule (baseline to rule). */
export const RULE_LABEL_LIFT = 5
/** Inter's ascender height as a fraction of the font size ("Stretch" has ascenders). */
export const LABEL_ASCENT = 0.76
/** Inter's descender depth as a fraction of the font size, for label-box maths. */
export const LABEL_DESCENT = 0.24
/** Minimum gap between a rule label's top and the plane's top edge. */
export const LABEL_CLEARANCE = 6
/** Room a marker (r=4 dot plus 2px ring, or the star) needs inside the plane. */
export const MARKER_CLEARANCE = 8
export const DEFAULT_PLOT_INSETS: PlotInsets = {
  left: PLOT_LEFT,
  right: PLOT_RIGHT,
  top: PLOT_TOP,
  bottom: PLOT_BOTTOM,
}
/** Upper bound on how many value steps the floor may drop to clear the bottom edge. */
const MAX_FLOOR_STEPS = 10

function parseDay(date: string): number {
  const parts = date.split('-')
  if (parts.length === 3) {
    return Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  }
  const parsed = Date.parse(date)
  return Number.isNaN(parsed) ? Number.NaN : parsed
}

/**
 * Carry the last non-deload band values through every deload week, so the band
 * runs FLAT across a deload instead of continuing to climb against work the plan
 * did not ask for (plan §2d: a deload flattens the band and suspends the verdict).
 */
export function flattenDeloadWeeks(
  expected: GoalExpectedPoint[],
  weeks: GoalTrajectoryWeek[]
): GoalExpectedPoint[] {
  const deload = new Set(weeks.filter((w) => w.isDeload).map((w) => w.index))
  let held: { low: number; high: number } | undefined
  return expected.map((point) => {
    if (!deload.has(point.weekIndex)) {
      held = { low: point.low, high: point.high }
      return point
    }
    return held ? { weekIndex: point.weekIndex, low: held.low, high: held.high } : point
  })
}

/**
 * Place an actual on the week axis. `weekIndex` wins; otherwise `ts` is located
 * between the bracketing week `startDate`s and returned as a fractional week.
 * `undefined` means "not placeable" and the caller drops the point.
 */
export function resolveActualWeek(
  actual: GoalActualPoint,
  weeks: GoalTrajectoryWeek[]
): number | undefined {
  if (actual.weekIndex !== undefined) return actual.weekIndex
  if (!actual.ts) return undefined
  const dated = weeks
    .filter((w) => w.startDate)
    .map((w) => ({ index: w.index, t: parseDay(w.startDate as string) }))
    .filter((w) => !Number.isNaN(w.t))
    .sort((a, b) => a.t - b.t)
  if (dated.length === 0) return undefined
  const t = parseDay(actual.ts)
  if (Number.isNaN(t)) return undefined
  if (t <= dated[0].t) return dated[0].index
  for (let i = 0; i < dated.length - 1; i++) {
    const a = dated[i]
    const b = dated[i + 1]
    if (t >= a.t && t <= b.t) {
      const span = b.t - a.t
      const f = span === 0 ? 0 : (t - a.t) / span
      return a.index + f * (b.index - a.index)
    }
  }
  return dated[dated.length - 1].index
}

function weekDomain(
  expected: GoalExpectedPoint[],
  weeks: GoalTrajectoryWeek[],
  actualWeeks: number[]
): { min: number; max: number } {
  const all = [
    ...expected.map((p) => p.weekIndex),
    ...weeks.map((w) => w.index),
    ...actualWeeks,
  ].filter((n) => Number.isFinite(n))
  if (all.length === 0) return { min: 0, max: 1 }
  const min = Math.min(...all)
  const max = Math.max(...all)
  return { min, max: max === min ? min + 1 : max }
}

/**
 * The floor sits strictly below the lowest value, on a VALUE_STEP multiple, so the
 * lowest point never lands on the plot's bottom edge (175 floors to 170, 176 to 175).
 */
export function paddedFloor(min: number, step = VALUE_STEP): number {
  return step * (Math.ceil(min / step) - 1)
}

/** Top of a rule label's glyphs, in px, for a rule drawn at `ruleY`. */
export function ruleLabelTop(ruleY: number, font = CHART_FONT): number {
  return ruleY - RULE_LABEL_LIFT - font * LABEL_ASCENT
}

/** Ascender-to-descender height of a rule label, in px. */
export function ruleLabelHeight(font = CHART_FONT): number {
  return font * (LABEL_ASCENT + LABEL_DESCENT)
}

/** Two rules closer than this in px are one rule as far as the labels are concerned. */
export const RULE_COINCIDENT = 0.5

/** Where a rule's label sits: `above` is the default lift, `below` clears a near neighbour. */
export interface RuleLabelPlacement {
  y: number
  side: 'above' | 'below'
}

export interface RuleLabelLayout {
  merged: boolean
  committed: RuleLabelPlacement
  stretch: RuleLabelPlacement
}

function above(ruleY: number): RuleLabelPlacement {
  return { y: ruleY - RULE_LABEL_LIFT, side: 'above' }
}

function below(ruleY: number, font: number): RuleLabelPlacement {
  return { y: ruleY + RULE_LABEL_LIFT + font * LABEL_ASCENT, side: 'below' }
}

/** A rule label's baseline just above its rule, or just below it. */
export function ruleLabelBaseline(ruleY: number, side: 'above' | 'below', font = CHART_FONT) {
  return side === 'above' ? above(ruleY).y : below(ruleY, font).y
}

/**
 * Lay the two rule labels out so they never overprint: coincident rules merge into
 * one label, and rules closer than a label's height push the LOWER label under its
 * own rule. VW-414: a calibrating goal has committed === stretch, which printed
 * "Committed 128" and "Stretch 128" on the same baseline.
 */
export function ruleLabelLayout(
  committedY: number,
  stretchY: number,
  font = CHART_FONT
): RuleLabelLayout {
  const gap = Math.abs(committedY - stretchY)
  if (gap <= RULE_COINCIDENT) {
    return { merged: true, committed: above(committedY), stretch: above(stretchY) }
  }
  const stretchIsLower = stretchY > committedY
  const crowded = gap < ruleLabelHeight(font)
  return {
    merged: false,
    committed: crowded && !stretchIsLower ? below(committedY, font) : above(committedY),
    stretch: crowded && stretchIsLower ? below(stretchY, font) : above(stretchY),
  }
}

/** A value that must sit at least `need` px below the plot top. */
interface Clearance {
  value: number
  need: number
}

interface ScaleInput {
  values: number[]
  rules: number[]
  plot: PlotRect
  font: number
}

function topClearances({ values, rules, plot, font }: ScaleInput): Clearance[] {
  // The inverse of ruleLabelTop: the highest a rule may sit and keep its label clear.
  const lowestRuleY = planeRect(plot).y + LABEL_CLEARANCE + RULE_LABEL_LIFT + font * LABEL_ASCENT
  const labelNeed = lowestRuleY - plot.top
  return [
    ...rules.map((value) => ({ value, need: labelNeed })),
    ...values.map((value) => ({ value, need: MARKER_CLEARANCE })),
  ]
}

/**
 * The smallest domain top that keeps every value `need` px below the plot top:
 * y(v) >= top + need  <=>  ceiling >= floor + (v - floor) * H / (H - need).
 */
function ceilingFor(floor: number, clearances: Clearance[], height: number): number {
  return clearances.reduce((ceiling, { value, need }) => {
    const usable = Math.max(height * 0.4, height - need)
    return Math.max(ceiling, floor + ((value - floor) * height) / usable)
  }, floor + VALUE_STEP)
}

/**
 * Value scale. The floor starts strictly below the lowest value and steps down
 * until the lowest mark clears the bottom edge; the top pads until every rule
 * label and marker clears the plane's top edge. Both derive from the label font
 * and the plot height, so a 220px phone pads more value range than a 340px wall.
 */
function valueScale(input: ScaleInput) {
  const all = [...input.values, ...input.rules]
  const min = all.length > 0 ? Math.min(...all) : 0
  const height = input.plot.bottom - input.plot.top
  const clearances = topClearances(input)
  let floor = paddedFloor(min)
  let ceiling = ceilingFor(floor, clearances, height)
  for (let i = 0; i < MAX_FLOOR_STEPS; i++) {
    const gap = ((min - floor) / (ceiling - floor)) * height
    if (gap >= MARKER_CLEARANCE) break
    floor -= VALUE_STEP
    ceiling = ceilingFor(floor, clearances, height)
  }
  return scaleLinear().domain([floor, ceiling]).range([input.plot.bottom, input.plot.top])
}

// A non-finite reading would reach the line path, the dots and the summary as "NaN".
function placeActuals(input: GoalTrajectoryGeometryInput) {
  return input.actuals
    .filter((a) => Number.isFinite(a.value))
    .map((actual, index) => ({ actual, index, week: resolveActualWeek(actual, input.weeks) }))
    .filter(
      (a): a is { actual: GoalActualPoint; index: number; week: number } => a.week !== undefined
    )
    .sort((a, b) => a.week - b.week)
}

function plotRect(width: number, height: number, insets = DEFAULT_PLOT_INSETS): PlotRect {
  return {
    left: insets.left,
    right: Math.max(insets.left + 1, width - insets.right),
    top: insets.top,
    bottom: Math.max(insets.top + 1, height - insets.bottom),
  }
}

function planeRect(plot: PlotRect): PlaneRect {
  const y = Math.max(0, plot.top - PLANE_OVERHANG)
  return { x: plot.left, y, width: plot.right - plot.left, height: plot.bottom - y }
}

/** One week's column, clipped to the plot. */
function weekColumn(
  weekIndex: number,
  plot: PlotRect,
  weekSpan: number,
  toX: (weekIndex: number) => number
): DeloadRect {
  const centre = toX(weekIndex)
  const left = Math.max(plot.left, centre - weekSpan / 2)
  const right = Math.min(plot.right, centre + weekSpan / 2)
  return { weekIndex, x: left, width: Math.max(0, right - left) }
}

function deloadRects(
  weeks: GoalTrajectoryWeek[],
  plot: PlotRect,
  weekSpan: number,
  toX: (weekIndex: number) => number
): DeloadRect[] {
  return weeks.filter((w) => w.isDeload).map((w) => weekColumn(w.index, plot, weekSpan, toX))
}

export interface BandSlice {
  x: number
  top: number
  bottom: number
}

// Pixel-space ordering: this is what makes a loss goal (low > high) draw the
// same well-formed band as a gain goal.
function bandSlices(
  expected: GoalExpectedPoint[],
  toX: (weekIndex: number) => number,
  toY: (value: number) => number
): BandSlice[] {
  return expected
    .map((p) => {
      const a = toY(p.low)
      const b = toY(p.high)
      return { x: toX(p.weekIndex), top: Math.min(a, b), bottom: Math.max(a, b) }
    })
    .sort((a, b) => a.x - b.x)
}

function ringOf(slices: BandSlice[]): GeometryPoint[] {
  const top = slices.map((p) => ({ x: p.x, y: p.top }))
  const bottom = slices.map((p) => ({ x: p.x, y: p.bottom }))
  return [...top, ...bottom.reverse()]
}

function actualCoords(
  placed: ReturnType<typeof placeActuals>,
  toX: (weekIndex: number) => number,
  toY: (value: number) => number
): ActualCoord[] {
  return placed.map((p, i) => ({
    x: toX(p.week),
    y: toY(p.actual.value),
    value: p.actual.value,
    weekIndex: p.week,
    isPR: p.actual.isPR === true,
    matched: p.actual.matched !== false,
    index: i,
  }))
}

/**
 * The band path, optionally narrowed about its centre line: `spread` 1 is the
 * full band, 0.5 the middle half of it at every week.
 */
export function bandPathAt(slices: BandSlice[], spread = 1, curve: BandCurve = 'linear'): string {
  if (slices.length < 2) return ''
  const half = (d: BandSlice): number => ((d.bottom - d.top) / 2) * spread
  const centre = (d: BandSlice): number => (d.top + d.bottom) / 2
  const shape = area<BandSlice>()
    .x((d) => d.x)
    .y0((d) => centre(d) + half(d))
    .y1((d) => centre(d) - half(d))
  return (curve === 'monotone' ? shape.curve(curveMonotoneX) : shape)(slices) ?? ''
}

/**
 * The band's centre line as a stroked path. VW-414: when the plan's committed and
 * stretch edges coincide the band has no area to fill, so the ramp it describes is
 * drawn as an edge instead. Same curve as the fill, so the two never disagree.
 */
export function bandCentrePath(slices: BandSlice[], curve: BandCurve = 'linear'): string {
  if (slices.length < 2) return ''
  const shape = line<BandSlice>()
    .x((d) => d.x)
    .y((d) => (d.top + d.bottom) / 2)
  return (curve === 'monotone' ? shape.curve(curveMonotoneX) : shape)(slices) ?? ''
}

/** Thickest the band gets, in px. Zero when every week's committed edge equals its stretch edge. */
export function bandThickness(slices: BandSlice[]): number {
  return slices.reduce((max, s) => Math.max(max, s.bottom - s.top), 0)
}

/**
 * Below this the band's fill cannot be seen from across the room, so the centre
 * edge is drawn instead. Measured on the band's THICKEST week, not its thinnest:
 * a normal band that starts pinched at week 1 (committed === stretch before any
 * divergence) is not degenerate and keeps the plain fill.
 */
export const BAND_MIN_THICKNESS = 1.5

/** One vertical strip of the band, spanning its full extent across the strip's width. */
export interface BandColumn {
  x: number
  width: number
  top: number
  bottom: number
}

/** Column width for gradient-painted bands; a 2px step is below what the eye resolves. */
export const BAND_COLUMN_STEP = 2

type Segment = { x0: number; x1: number; ys: number[] }

/**
 * The drawn edge as segments. d3's monotone cubic places both control points at
 * the thirds of each span, so a segment's x is linear in t and y(x) is exact.
 */
function edgeSegments(points: GeometryPoint[], curve: BandCurve): Segment[] {
  const shape = line<GeometryPoint>()
    .x((p) => p.x)
    .y((p) => p.y)
  const d = (curve === 'monotone' ? shape.curve(curveMonotoneX) : shape)(points) ?? ''
  const commands = d.match(/[MLC][^MLC]*/g) ?? []
  const segments: Segment[] = []
  let at = { x: 0, y: 0 }
  commands.forEach((command) => {
    const n = command.slice(1).split(',').map(Number)
    const end = { x: n[n.length - 2], y: n[n.length - 1] }
    if (command[0] === 'L') segments.push({ x0: at.x, x1: end.x, ys: [at.y, at.y, end.y, end.y] })
    if (command[0] === 'C') segments.push({ x0: at.x, x1: end.x, ys: [at.y, n[1], n[3], end.y] })
    at = end
  })
  return segments
}

function edgeYAt(segments: Segment[], x: number): number {
  const seg = segments.find((s) => x <= s.x1) ?? segments[segments.length - 1]
  const t = seg.x1 === seg.x0 ? 0 : Math.min(1, Math.max(0, (x - seg.x0) / (seg.x1 - seg.x0)))
  const [a, b, c, d] = seg.ys
  const u = 1 - t
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d
}

/**
 * The band cut into abutting integer-x columns, each covering the band's full
 * extent across its width, so a per-column gradient can follow the centre line
 * and a clip to the band path trims the overhang.
 */
export function bandColumns(slices: BandSlice[], curve: BandCurve = 'linear'): BandColumn[] {
  if (slices.length < 2) return []
  const top = edgeSegments(
    slices.map((s) => ({ x: s.x, y: s.top })),
    curve
  )
  const bottom = edgeSegments(
    slices.map((s) => ({ x: s.x, y: s.bottom })),
    curve
  )
  const columns: BandColumn[] = []
  const end = Math.ceil(slices[slices.length - 1].x)
  for (let x = Math.floor(slices[0].x); x < end; x += BAND_COLUMN_STEP) {
    const edges = [x, x + BAND_COLUMN_STEP / 2, x + BAND_COLUMN_STEP]
    const tops = edges.map((e) => edgeYAt(top, e))
    const bottoms = edges.map((e) => edgeYAt(bottom, e))
    columns.push({
      x,
      width: BAND_COLUMN_STEP,
      top: Math.min(...tops),
      bottom: Math.max(...bottoms),
    })
  }
  return columns
}

/**
 * Round-valued ticks, at most one more than asked. d3's step for a count can
 * overshoot it (a 14-unit span at 5 gives 7, at step 2), so the request shrinks
 * until the lines fit; one extra is allowed so a 25-unit span keeps its six
 * lines at step 5 rather than collapsing to three at step 10.
 */
export function cappedTicks(
  scale: { ticks: (count: number) => number[] },
  target: number
): number[] {
  const max = target + 1
  for (let count = target; count > 1; count--) {
    const ticks = scale.ticks(count)
    if (ticks.length <= max) return ticks
  }
  return scale.ticks(1).slice(0, max)
}

const actualLine = line<ActualCoord>()
  .x((d) => d.x)
  .y((d) => d.y)
  .curve(curveMonotoneX)

/** What a week column is worth in px, and where each column's centre sits. */
export interface TrajectoryWeekScale {
  /** Centre x of a week column, in the chart's own coordinate space. */
  toX: (weekIndex: number) => number
  /** Width of one week column in px. */
  span: number
  /** The week indices the axis spans, ascending. */
  weeks: number[]
  /** The plot's left and right edges — where the chart clips its week columns. */
  plot: { left: number; right: number }
}

export interface TrajectoryWeekScaleInput {
  expected: GoalExpectedPoint[]
  weeks: GoalTrajectoryWeek[]
  actuals: GoalActualPoint[]
  nextTarget?: GoalNextTarget
  width: number
  insets?: PlotInsets
}

/**
 * The chart's week axis on its own, for anything that has to line up with the
 * columns from outside the SVG — the folded card's week cells sit directly above
 * the plot and must share its x positions exactly, so they share this function
 * rather than a second copy of the same arithmetic.
 */
export function trajectoryWeekScale(input: TrajectoryWeekScaleInput): TrajectoryWeekScale {
  const plot = plotRect(input.width, 1, input.insets)
  const placed = placeActuals({ ...input, committed: 0, stretch: 0, height: 1 })
  const wks = weekDomain(input.expected, input.weeks, [
    ...placed.map((p) => p.week),
    ...(input.nextTarget ? [input.nextTarget.weekIndex] : []),
  ])
  const steps = Math.max(1, wks.max - wks.min)
  // The WEEK_INSET floor must not exceed half the plot, or the range inverts and spans go negative.
  const inset = Math.min(weekInset(plot.right - plot.left, steps + 1), (plot.right - plot.left) / 2)
  const xScale = scaleLinear()
    .domain([wks.min, wks.max])
    .range([plot.left + inset, plot.right - inset])
  return {
    toX: (weekIndex: number) => xScale(weekIndex),
    span: (plot.right - plot.left - 2 * inset) / steps,
    weeks: Array.from({ length: Math.round(steps) + 1 }, (_, i) => wks.min + i),
    plot: { left: plot.left, right: plot.right },
  }
}

/**
 * The next waypoint in px, with the dashed run that joins it to the latest
 * reading. The run is a straight segment on purpose: the actual line is a
 * monotone curve through measured points, and this is a plan, not a measurement.
 */
function nextTargetCoord(
  next: GoalNextTarget,
  actuals: ActualCoord[],
  toX: (weekIndex: number) => number,
  toY: (value: number) => number
): NextTargetCoord {
  const x = toX(next.weekIndex)
  const y = toY(next.value)
  const last = actuals[actuals.length - 1]
  return {
    x,
    y,
    weekIndex: next.weekIndex,
    value: next.value,
    leadPath: last ? `M${String(last.x)},${String(last.y)}L${String(x)},${String(y)}` : '',
  }
}

/**
 * Where "now" sits when the current week has no reading (VW-422): on the dashed
 * lead, at the value the lead passes through that week. Null when the week has a
 * reading (its filled point is "now"), when there is no lead to sit on, and from
 * the next target's week on: that week already has the target's hollow dot, and
 * a later week would extrapolate past the end of the lead.
 */
export function currentWeekPoint(
  currentWeek: number | undefined,
  actuals: readonly ActualCoord[],
  next: GoalNextTarget | undefined,
  toX: (weekIndex: number) => number,
  toY: (value: number) => number
): CurrentWeekPoint | null {
  const last = actuals[actuals.length - 1]
  if (currentWeek === undefined || !last || !next) return null
  if (actuals.some((a) => Math.round(a.weekIndex) === currentWeek)) return null
  if (currentWeek <= last.weekIndex || currentWeek >= next.weekIndex) return null
  const t = (currentWeek - last.weekIndex) / (next.weekIndex - last.weekIndex)
  const value = last.value + t * (next.value - last.value)
  return { x: toX(currentWeek), y: toY(value), weekIndex: currentWeek, value }
}

/**
 * Map a goal-progress payload onto chart pixels: the expected-band path, the
 * committed and stretch rules, y gridlines, the actual line with its PR stars,
 * deload shading and meso boundary rules.
 *
 * @example
 * const g = deriveTrajectoryGeometry({
 *   expected, committed: 185, stretch: 195, actuals, weeks, width: 1200, height: 340,
 * })
 * paint(g.bandPath, g.linePath)
 */
export function deriveTrajectoryGeometry(
  input: GoalTrajectoryGeometryInput
): GoalTrajectoryGeometry {
  const { committed, stretch, weeks, mesoBoundaries = [], width, height } = input
  const expected = flattenDeloadWeeks(input.expected, weeks)
  const placed = placeActuals(input)
  const plot = plotRect(width, height, input.insets)

  const next = input.nextTarget
  const values = [
    ...expected.flatMap((p) => [p.low, p.high]),
    ...placed.map((p) => p.actual.value),
    ...(next ? [next.value] : []),
  ].filter((v) => Number.isFinite(v))
  const rules = [committed, stretch].filter((v) => Number.isFinite(v))
  const week = trajectoryWeekScale({
    expected,
    weeks,
    actuals: input.actuals,
    ...(next ? { nextTarget: next } : {}),
    width,
    ...(input.insets ? { insets: input.insets } : {}),
  })
  const yScale = valueScale({ values, rules, plot, font: input.labelFont ?? CHART_FONT })
  const toX = week.toX
  const toY = (value: number): number => yScale(value)
  const [domainMin, domainMax] = yScale.domain()

  const slices = bandSlices(expected, toX, toY)
  const hasBand = slices.length >= 2
  const actuals = actualCoords(placed, toX, toY)
  const weekSpan = week.span

  return {
    hasBand,
    hasActuals: actuals.length > 0,
    toX,
    toY,
    weekSpan,
    domain: { min: domainMin, max: domainMax },
    bandPolygon: hasBand ? ringOf(slices) : [],
    bandPath: hasBand ? bandPathAt(slices, 1, input.bandCurve) : '',
    bandSlices: hasBand ? slices : [],
    bandIsDegenerate: hasBand && bandThickness(slices) < BAND_MIN_THICKNESS,
    bandEdgePath: hasBand ? bandCentrePath(slices, input.bandCurve) : '',
    // One actual is not a line: d3 emits "M42,266Z", a closed zero-length path
    // that paints nothing but still carries the drop-shadow filter (VW-414).
    linePath: actuals.length > 1 ? (actualLine(actuals) ?? '') : '',
    yTicks: cappedTicks(yScale, input.tickCount ?? DEFAULT_TICK_COUNT).map((value) => ({
      value,
      y: toY(value),
    })),
    committedY: toY(committed),
    stretchY: toY(stretch),
    actuals,
    nextTarget: next ? nextTargetCoord(next, actuals, toX, toY) : null,
    currentWeekPoint: currentWeekPoint(input.currentWeek, actuals, next, toX, toY),
    prStars: actuals.filter((a) => a.isPR),
    deloadRects: deloadRects(weeks, plot, weekSpan, toX),
    boundaries: mesoBoundaries.map((weekIndex) => ({ weekIndex, x: toX(weekIndex) })),
    plot,
    plane: planeRect(plot),
  }
}
