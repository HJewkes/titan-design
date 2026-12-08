import type { Pt } from './math'
import { monotoneCubics, splitCurveAtX, type Cubic } from './monotone'
import type { HistoryScales } from './scales'
import type { Band, FrameContext } from './scene'
import type { IndexRange } from './types'

/** Slack around the screen when deciding what can be seen, px. */
const SCREEN_MARGIN = 2

/** The boundary curves of one unbroken stretch of band, low to high. */
export type Curves = Cubic[][]

export interface Stretch {
  curves: Curves
  /** Stops short of the cut, so its newest end shows once the slab turns. */
  open: boolean
}

/** A band on either side of the cut. Only what can reach the screen; empty once it has faded out. */
export interface BandCut {
  /** Left of the cut, oldest first. The stretch that is not `open` ends on the cut. */
  before: Stretch[]
  after: Curves[]
  /** Boundary positions on the cut, low to high; null when the series has no interval there. */
  at: Pt[] | null
}

type ScreenX = (index: number) => number

const screenX =
  (band: Band, scales: HistoryScales, pan: number): ScreenX =>
  (index) =>
    scales.xOf(band.points[index]!.t) - pan

/** Index of the first point for which `isPast` holds, or `count` when none does. Points are in time order. */
function firstIndex(count: number, isPast: (index: number) => boolean): number {
  let [low, high] = [0, count]
  while (low < high) {
    const mid = (low + high) >> 1
    if (isPast(mid)) high = mid
    else low = mid + 1
  }
  return low
}

const still = (p: Pt): Cubic => ({ p0: p, c1: p, c2: p, p1: p })

/**
 * The boundary curves of `run` between points `from` and `to`. They are the same curves the whole
 * run would give there: one extra point each side supplies the end tangents. A run of a single
 * reading has no curve, so it gets a zero-length one that the cut can extend level.
 */
function curvesBetween(
  band: Band,
  run: IndexRange,
  scales: HistoryScales,
  pan: number,
  [from, to]: IndexRange
): Curves {
  const start = Math.max(run[0], from - 1)
  const points = band.points.slice(start, Math.min(run[1], to + 1) + 1)
  const xs = points.map((p) => scales.xOf(p.t) - pan)
  const count = points[0]?.bounds.length ?? 0
  return Array.from({ length: count }, (_, j) => {
    const ys = points.map((p) => scales.yOf(p.bounds[j]!))
    return run[0] === run[1]
      ? [still({ x: xs[0]!, y: ys[0]! })]
      : monotoneCubics(xs, ys).slice(from - start, to - start)
  })
}

/** The step of `run` the cut falls in, as a pair of point indices. */
function cutStep(band: Band, run: IndexRange, x: ScreenX, cutX: number): IndexRange {
  const after = firstIndex(band.points.length, (i) => x(i) > cutX)
  const from = Math.max(run[0], Math.min(run[1] - 1, after - 1))
  return [from, Math.min(run[1], from + 1)]
}

/** Where each boundary crosses the cut. Needs only the one step of the band the cut falls in. */
export function boundsAtCut(
  band: Band,
  scales: HistoryScales,
  pan: number,
  cutX: number
): Pt[] | null {
  const run = band.runs[band.cutRun]
  if (!run) return null
  const step = cutStep(band, run, screenX(band, scales, pan), cutX)
  return curvesBetween(band, run, scales, pan, step).map((curve) => splitCurveAtX(curve, cutX).at)
}

/**
 * The left-most plot x that can reach the screen. Turning swings older parts of the slab into
 * view, so this moves left as the slab turns and zooms.
 */
function leftmostVisible(band: Band, { pose, scales }: FrameContext): number {
  const perPx = pose.scale * pose.axes.time.x
  if (perPx <= 0) return -Infinity
  const [lowest, highest] = band.valueExtent
  const tallest = Math.max(
    Math.abs(pose.pivot.y - scales.yOf(lowest)),
    Math.abs(pose.pivot.y - scales.yOf(highest))
  )
  const sideways =
    tallest * pose.scale * Math.abs(pose.axes.value.x) +
    Math.abs(band.depth) +
    pose.halfDepth +
    SCREEN_MARGIN
  return pose.pivot.x - (pose.centre.x + sideways) / perPx
}

/** The points whose curves can be seen: back from the cut for the slab, on to the right edge for the tail. */
function visibleRange(band: Band, ctx: FrameContext, body: boolean, tail: boolean): IndexRange {
  const x = screenX(band, ctx.scales, ctx.pan)
  const count = band.points.length
  const cutRun = band.runs[band.cutRun]
  const [cutFrom, cutTo] = cutRun
    ? cutStep(band, cutRun, x, ctx.cutX)
    : [band.lastIndex + 1, band.lastIndex]
  const left = leftmostVisible(band, ctx)
  const right = ctx.scene.layout.width + SCREEN_MARGIN
  const from = body ? Math.max(0, firstIndex(count, (i) => x(i) >= left) - 1) : cutFrom
  const to = tail
    ? Math.min(
        count - 1,
        firstIndex(count, (i) => x(i) > right)
      )
    : cutTo
  return cutRun ? [Math.min(from, cutFrom), Math.max(to, cutTo)] : [from, to]
}

/**
 * Cut the band at `ctx.cutX`, keeping only what can be seen. Each side is dropped altogether once
 * it has faded out, so a frame costs what is on screen, not what is in the data. A run that stops
 * before the focus stays whole on the slab; one that starts after it stays whole in the tail.
 */
export function cutBand(band: Band, at: Pt[] | null, ctx: FrameContext): BandCut {
  const { tracks } = ctx
  const body = tracks.bodyFarFade < 1 || tracks.bodyNearFade < 1
  const tail = tracks.tailFade < 1
  const cut: BandCut = { before: [], after: [], at }
  if (band.points.length === 0 || (!body && !tail)) return cut
  const [from, to] = visibleRange(band, ctx, body, tail)
  band.runs.forEach((run, index) => {
    const seen: IndexRange = [Math.max(run[0], from), Math.min(run[1], to)]
    if (seen[0] > seen[1]) return
    const curves = curvesBetween(band, run, ctx.scales, ctx.pan, seen)
    if (index === band.cutRun) {
      const splits = curves.map((curve) => splitCurveAtX(curve, ctx.cutX))
      if (body) cut.before.push({ curves: splits.map((s) => s.before), open: false })
      if (tail) cut.after.push(splits.map((s) => s.after))
    } else if (index < band.runsBefore) {
      if (body) cut.before.push({ curves, open: true })
    } else if (tail) cut.after.push(curves)
  })
  return cut
}
