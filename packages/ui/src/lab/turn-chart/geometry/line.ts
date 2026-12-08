import { dotOpacityFor } from './bins'
import { lerp, type Pt } from './math'
import type { Band, FrameContext } from './scene'
import type { IndexRange, ModelPoint, PathData, SeriesFrame } from './types'

const OUTSIDE_DOT_SCALE = 1.25

interface Reading extends Pt {
  focus: boolean
  outside: boolean
}

const isOutside = (value: number, bounds: number[]): boolean =>
  value < bounds[0]! || value > bounds[bounds.length - 1]!

const pointAtX = (a: Pt, b: Pt, x: number): Pt => ({
  x,
  y: lerp(a.y, b.y, (x - a.x) / (b.x - a.x)),
})

/** Where the lines' retreating end is: it runs from the oldest reading of any series to the focus. */
function lineFront({ scene, scales, pan, tracks, focusX }: FrameContext): number | undefined {
  if (scene.firstReadingT === undefined) return undefined
  return lerp(Math.max(scales.xOf(scene.firstReadingT) - pan, 0), focusX, tracks.retract)
}

/** Index of the oldest point at or right of `frontX`, looking back from the focus. */
function oldestShowing(band: Band, frontX: number, x: (p: ModelPoint) => number): number {
  let start = band.lastIndex + 1
  while (start > 0 && x(band.points[start - 1]!) >= frontX) start--
  return start
}

/** The part of one run from point `start` to the focus: its readings, and the line into the first of them. */
function runLine(
  band: Band,
  run: IndexRange,
  start: number,
  frontX: number,
  ctx: FrameContext
): { path: PathData; kept: Reading[] } {
  const { scales, pan, scene } = ctx
  const at = (p: ModelPoint): Pt => ({ x: scales.xOf(p.t) - pan, y: scales.yOf(p.value!) })
  const from = Math.max(run[0], start)
  const kept = band.points
    .slice(from, Math.min(run[1], band.lastIndex) + 1)
    .filter((p) => p.value !== null)
    .map((p) => ({
      ...at(p),
      focus: p.t === scene.basis.focusT,
      outside: isOutside(p.value!, p.bounds),
    }))
  let before = from - 1
  while (before >= run[0] && band.points[before]!.value === null) before--
  const previous = before >= run[0] ? band.points[before] : undefined
  const entry = previous && kept[0] ? [pointAtX(at(previous), kept[0], frontX)] : []
  return { path: [...entry, ...kept].map((v, i) => [i === 0 ? 'M' : 'L', v.x, v.y] as const), kept }
}

/**
 * The line through the readings and a dot on each, broken where the readings are. It retracts
 * from the oldest reading to the focus, and only the part still showing is worked out.
 */
export function buildLine(band: Band, ctx: FrameContext): SeriesFrame['line'] {
  const frontX = lineFront(ctx)
  const dotOpacity = dotOpacityFor(ctx.scene.basis.gap, ctx.scales.pxPerUnit)
  if (frontX === undefined || ctx.tracks.retract >= 1) return { path: [], dots: [], dotOpacity }
  const start = oldestShowing(band, frontX, (p) => ctx.scales.xOf(p.t) - ctx.pan)
  const lines = band.runs
    .filter((run) => run[1] >= start && run[0] <= band.lastIndex)
    .map((run) => runLine(band, run, start, frontX, ctx))
  const dots = band.binned
    ? outlierRings(band, frontX, ctx)
    : lines.flatMap((line) => line.kept).filter((v) => !v.focus && (v.outside || dotOpacity > 0))
  return { path: lines.flatMap((line) => line.path), dots: dots.map(toDot(ctx)), dotOpacity }
}

const toDot =
  ({ scales }: FrameContext) =>
  (v: Reading): SeriesFrame['line']['dots'][number] => ({
    x: v.x,
    y: v.y,
    r: scales.dotRadius * (v.outside ? OUTSIDE_DOT_SCALE : 1),
    outside: v.outside,
  })

/** At a bin level the line is a trend through the bins; readings outside their interval keep their ring. */
function outlierRings(band: Band, frontX: number, { scales, pan, scene }: FrameContext): Reading[] {
  return band.outliers
    .map((p) => ({
      x: scales.xOf(p.t) - pan,
      y: scales.yOf(p.value!),
      focus: p.t === scene.basis.focusT,
      outside: true,
    }))
    .filter((v) => !v.focus && v.x >= frontX && v.x <= scene.layout.width)
}
