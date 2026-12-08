import { evalMonotone } from './monotone'
import type {
  FocusReading,
  IndexRange,
  IntervalPoint,
  ModelPoint,
  SeriesModel,
  TurnModel,
  TurnPeriod,
  TurnSeries,
  ZoneKey,
} from './types'

export interface ModelOptions {
  /** The time the slice shows. Defaults to the newest reading that has a value, in any series. */
  focus?: number | Date
  /** Readings further apart than this, in the unit of `x`, are not joined. Defaults to joining all. */
  maxGap?: number
}

const toNumber = (t: number | Date): number => (t instanceof Date ? t.getTime() : t)

const hasInner = (p: IntervalPoint): boolean =>
  Number.isFinite(p.innerLow) && Number.isFinite(p.innerHigh)

function toModelPoint(p: IntervalPoint, nested: boolean): ModelPoint {
  const value = p.y !== null && Number.isFinite(p.y) ? p.y : null
  const bounds = nested ? [p.low, p.innerLow!, p.innerHigh!, p.high] : [p.low, p.high]
  return { t: toNumber(p.x), value, bounds }
}

const isUsable = (p: IntervalPoint): boolean =>
  Number.isFinite(toNumber(p.x)) && Number.isFinite(p.low) && Number.isFinite(p.high)

/** Index ranges of points with no step between neighbours longer than `maxGap`. */
export function splitRuns(points: ModelPoint[], maxGap: number): IndexRange[] {
  if (points.length === 0) return []
  const starts = [
    0,
    ...points.flatMap((p, i) => (i > 0 && p.t - points[i - 1]!.t > maxGap ? [i] : [])),
  ]
  return starts.map((from, n) => [from, (starts[n + 1] ?? points.length) - 1] as const)
}

/** The time of the valued reading nearest `focus`, or of the newest one. */
function resolveFocusTime(all: ModelPoint[], focus: number | Date | undefined): number {
  const valued = all.filter((p) => p.value !== null).map((p) => p.t)
  if (valued.length === 0) return all.reduce((latest, p) => Math.max(latest, p.t), all[0]?.t ?? 0)
  if (focus === undefined) return valued.reduce((latest, t) => Math.max(latest, t))
  const target = toNumber(focus)
  return valued.reduce((best, t) => (Math.abs(t - target) < Math.abs(best - target) ? t : best))
}

/** A series' interval at `focusT`: its own reading there, or the band read between its neighbours. */
function focusReading(
  points: ModelPoint[],
  runs: IndexRange[],
  focusT: number
): FocusReading | null {
  const exact = points.find((p) => p.t === focusT)
  if (exact) return { value: exact.value, bounds: exact.bounds }
  const run = runs.find(([from, to]) => points[from]!.t <= focusT && points[to]!.t >= focusT)
  if (!run) return null
  const inRun = points.slice(run[0], run[1] + 1)
  const times = inRun.map((p) => p.t)
  return {
    value: null,
    bounds: inRun[0]!.bounds.map((_, j) =>
      evalMonotone(
        times,
        inRun.map((p) => p.bounds[j]!),
        focusT
      )
    ),
  }
}

type Cleaned = Pick<SeriesModel, 'key' | 'label' | 'points' | 'zones'>

function cleanSeries(series: TurnSeries): Cleaned {
  const usable = series.points.filter(isUsable)
  const nested = usable.length > 0 && usable.every(hasInner)
  const points = usable.map((p) => toModelPoint(p, nested)).sort((a, b) => a.t - b.t)
  const zones: ZoneKey[] = nested ? ['lower', 'inner', 'upper'] : ['inner']
  return { key: series.id, label: series.label, points, zones }
}

const samePoint = (a: IntervalPoint, b: IntervalPoint): boolean =>
  a === b ||
  (toNumber(a.x) === toNumber(b.x) &&
    a.y === b.y &&
    a.low === b.low &&
    a.high === b.high &&
    a.innerLow === b.innerLow &&
    a.innerHigh === b.innerHigh)

const samePoints = (a: readonly IntervalPoint[], b: readonly IntervalPoint[]): boolean =>
  a === b || (a.length === b.length && a.every((p, i) => samePoint(p, b[i]!)))

/** Whether two inputs hold the same readings, whatever arrays and objects they arrive in. */
export const sameData = (a: readonly TurnSeries[], b: readonly TurnSeries[]): boolean =>
  a === b ||
  (a.length === b.length &&
    a.every(
      (s, i) => s.id === b[i]!.id && s.label === b[i]!.label && samePoints(s.points, b[i]!.points)
    ))

/** Whether two period lists describe the same views. */
export const samePeriods = (a: readonly TurnPeriod[], b: readonly TurnPeriod[]): boolean =>
  a === b ||
  (a.length === b.length &&
    a.every((p, i) => p.id === b[i]!.id && p.label === b[i]!.label && p.span === b[i]!.span))

/** Each period's span in the unit of `x`. `'all'` reaches back to the oldest reading of any series. */
export function resolveSpans(periods: readonly TurnPeriod[], model: TurnModel): number[] {
  const times = model.series.flatMap((s) => s.points.map((p) => p.t))
  const oldest = times.length > 0 ? Math.min(...times) : model.focusT
  const all = Math.max(model.focusT - oldest, 1)
  return periods.map((p) => (p.span === 'all' ? all : p.span))
}

/**
 * Clean and sort the input: one or several named series that share the time and value axes. Points without a finite time or interval are dropped. Every series is cut at the
 * same focus time: the valued reading nearest `focus`, or the newest valued reading.
 */
export function buildModel(input: readonly TurnSeries[], options: ModelOptions = {}): TurnModel {
  const cleaned = input.map(cleanSeries)
  const focusT = resolveFocusTime(
    cleaned.flatMap((s) => s.points),
    options.focus
  )
  const series = cleaned.map((s) => {
    const runs = splitRuns(s.points, options.maxGap ?? Infinity)
    return { ...s, runs, focus: focusReading(s.points, runs, focusT) }
  })
  return { series, focusT }
}
