import { evalMonotone } from './monotone'
import type { FocusReading, IndexRange, IntervalPoint, ModelPoint, SeriesModel, TurnModel, TurnSeries, ZoneKey } from './types'

export interface ModelOptions {
  /** The time the slice shows. Defaults to the newest reading that has a value, in any series. */
  focus?: number | Date
  /** Readings further apart than this, in the unit of `t`, are not joined. Defaults to joining all. */
  maxGap?: number
}

const toNumber = (t: number | Date): number => (t instanceof Date ? t.getTime() : t)

const hasInner = (p: IntervalPoint): boolean => Number.isFinite(p.innerLow) && Number.isFinite(p.innerHigh)

function toModelPoint(p: IntervalPoint, nested: boolean): ModelPoint {
  const value = p.value !== null && Number.isFinite(p.value) ? p.value : null
  const bounds = nested ? [p.low, p.innerLow!, p.innerHigh!, p.high] : [p.low, p.high]
  return { t: toNumber(p.t), value, bounds }
}

const isUsable = (p: IntervalPoint): boolean =>
  Number.isFinite(toNumber(p.t)) && Number.isFinite(p.low) && Number.isFinite(p.high)

/** Index ranges of points with no step between neighbours longer than `maxGap`. */
function splitRuns(points: ModelPoint[], maxGap: number): IndexRange[] {
  if (points.length === 0) return []
  const starts = [0, ...points.flatMap((p, i) => (i > 0 && p.t - points[i - 1]!.t > maxGap ? [i] : []))]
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
function focusReading(points: ModelPoint[], runs: IndexRange[], focusT: number): FocusReading | null {
  const exact = points.find((p) => p.t === focusT)
  if (exact) return { value: exact.value, bounds: exact.bounds }
  const run = runs.find(([from, to]) => points[from]!.t <= focusT && points[to]!.t >= focusT)
  if (!run) return null
  const inRun = points.slice(run[0], run[1] + 1)
  const times = inRun.map((p) => p.t)
  return { value: null, bounds: inRun[0]!.bounds.map((_, j) => evalMonotone(times, inRun.map((p) => p.bounds[j]!), focusT)) }
}

type Cleaned = Pick<SeriesModel, 'key' | 'label' | 'points' | 'zones'>

function cleanSeries(series: TurnSeries): Cleaned {
  const usable = series.data.filter(isUsable)
  const nested = usable.length > 0 && usable.every(hasInner)
  const points = usable.map((p) => toModelPoint(p, nested)).sort((a, b) => a.t - b.t)
  const zones: ZoneKey[] = nested ? ['lower', 'inner', 'upper'] : ['inner']
  return { key: series.key, label: series.label, points, zones }
}

export type TurnData = readonly IntervalPoint[] | readonly TurnSeries[]

const isSeriesList = (input: TurnData): input is readonly TurnSeries[] => input.length > 0 && 'data' in input[0]!

const samePoint = (a: IntervalPoint, b: IntervalPoint): boolean =>
  a === b ||
  (toNumber(a.t) === toNumber(b.t) && a.value === b.value && a.low === b.low && a.high === b.high && a.innerLow === b.innerLow && a.innerHigh === b.innerHigh)

const samePoints = (a: readonly IntervalPoint[], b: readonly IntervalPoint[]): boolean =>
  a === b || (a.length === b.length && a.every((p, i) => samePoint(p, b[i]!)))

const sameSeriesList = (a: readonly TurnSeries[], b: readonly TurnSeries[]): boolean =>
  a.length === b.length && a.every((s, i) => s.key === b[i]!.key && s.label === b[i]!.label && samePoints(s.data, b[i]!.data))

/** Whether two inputs hold the same readings, whatever arrays and objects they arrive in. */
export function sameData(a: TurnData, b: TurnData): boolean {
  if (a === b) return true
  if (isSeriesList(a)) return isSeriesList(b) && sameSeriesList(a, b)
  return !isSeriesList(b) && samePoints(a, b)
}

/**
 * Clean and sort the input: one list of readings, or several named series that share the time and
 * value axes. Points without a finite time or interval are dropped. Every series is cut at the
 * same focus time: the valued reading nearest `focus`, or the newest valued reading.
 */
export function buildModel(input: TurnData, options: ModelOptions = {}): TurnModel {
  const list: readonly TurnSeries[] = isSeriesList(input) ? input : [{ key: 'series', label: '', data: input }]
  const cleaned = list.map(cleanSeries)
  const focusT = resolveFocusTime(cleaned.flatMap((s) => s.points), options.focus)
  const series = cleaned.map((s) => {
    const runs = splitRuns(s.points, options.maxGap ?? Infinity)
    return { ...s, runs, focus: focusReading(s.points, runs, focusT) }
  })
  return { series, focusT }
}
