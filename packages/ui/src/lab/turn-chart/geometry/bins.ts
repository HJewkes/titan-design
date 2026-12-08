import { splitRuns } from './model'
import type { ModelPoint, SeriesModel } from './types'

/**
 * Long periods of daily readings put more readings on screen than there are pixels. Readings are
 * grouped into time bins instead: level k's bins are 2^k typical gaps wide, so a level nests in the
 * next. A frame draws the coarsest level whose bins are at most `BIN_PX` wide on screen.
 */
export const BIN_PX = 2
/** The newest readings stay raw over this many bins, so the cut and the slab's near end are exact. */
const RAW_BINS = 4
/** Px between readings over which their dots fade in as the chart zooms in. */
const DOTS_FROM_PX = 3
const DOTS_FULL_PX = 6

const mean = (values: number[]): number => values.reduce((sum, v) => sum + v, 0) / values.length

/** One bin: the outer envelope of its intervals, the mean of the inner bounds and of its readings. */
function binPoint(points: ModelPoint[]): ModelPoint {
  const count = points[0]!.bounds.length
  const bounds = Array.from({ length: count }, (_, j) => {
    const column = points.map((p) => p.bounds[j]!)
    if (j === 0) return Math.min(...column)
    if (j === count - 1) return Math.max(...column)
    return mean(column)
  })
  const values = points.flatMap((p) => (p.value === null ? [] : [p.value]))
  return {
    t: mean(points.map((p) => p.t)),
    value: values.length > 0 ? mean(values) : null,
    bounds,
  }
}

/** Points older than the raw stretch grouped into bins `width` wide, counted back from `focusT`. */
function binnedPoints(points: ModelPoint[], width: number, focusT: number): ModelPoint[] {
  const rawFrom = focusT - RAW_BINS * width
  const bins = new Map<number, ModelPoint[]>()
  const out: ModelPoint[] = []
  for (const p of points) {
    if (p.t > rawFrom) {
      out.push(p)
      continue
    }
    const key = Math.floor((focusT - p.t) / width)
    const bin = bins.get(key)
    if (bin) bin.push(p)
    else bins.set(key, [p])
  }
  const binned = [...bins.values()].map(binPoint)
  return [...binned, ...out].sort((a, b) => a.t - b.t)
}

const isOutside = (p: ModelPoint): boolean =>
  p.value !== null && (p.value < p.bounds[0]! || p.value > p.bounds[p.bounds.length - 1]!)

/** Readings outside their own interval: drawn as rings at every level, so a spike never averages away. */
export const outliersOf = (series: SeriesModel): ModelPoint[] => series.points.filter(isOutside)

/** The series at bin level `level`; level 0 is the series itself. */
export function binSeries(
  series: SeriesModel,
  level: number,
  gap: number,
  focusT: number,
  maxGap: number
): SeriesModel {
  if (level === 0 || gap <= 0) return series
  const width = gap * 2 ** level
  const points = binnedPoints(series.points, width, focusT)
  return { ...series, points, runs: splitRuns(points, Math.max(maxGap, 2 * width)) }
}

/** How many levels can ever be drawn: until a bin is `BIN_PX` wide at the least px per unit. */
export function levelCount(gap: number, minPxPerUnit: number): number {
  if (gap <= 0 || minPxPerUnit <= 0) return 1
  return Math.max(1, Math.ceil(Math.log2(BIN_PX / (gap * minPxPerUnit))) + 1)
}

/** The coarsest level whose bins are at most `BIN_PX` wide at `pxPerUnit`. */
export function levelFor(gap: number, pxPerUnit: number, count: number): number {
  if (gap <= 0 || pxPerUnit <= 0) return 0
  const level = Math.floor(Math.log2(BIN_PX / (gap * pxPerUnit)))
  return Math.min(count - 1, Math.max(0, level))
}

/** Dots fade in as neighbouring readings move apart, from 3 px to 6 px. */
export function dotOpacityFor(gap: number, pxPerUnit: number): number {
  if (gap <= 0) return 1
  const along = (gap * pxPerUnit - DOTS_FROM_PX) / (DOTS_FULL_PX - DOTS_FROM_PX)
  const t = Math.min(1, Math.max(0, along))
  return t * t * (3 - 2 * t)
}
