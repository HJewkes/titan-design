import type { Pt } from './math'
import { scaleBasis, sliceScale, sliceStackHeight, type HistoryScales, type ScaleBasis, type SliceScale } from './scales'
import type { SlabPose } from './slab'
import { tickSet, type TickSet } from './ticks'
import type { TurnTracks } from './timeline'
import type { FocusReading, IndexRange, ModelPoint, SeriesModel, TurnLayout, TurnModel, TurnSpans, ZoneKey } from './types'

export interface FrameOptions {
  spans: TurnSpans
  /** Value extent of the slice track. Defaults to the focus intervals padded to 80% of the track. */
  sliceDomain?: readonly [number, number]
  formatTick: (t: number, view: 'short' | 'long') => string
  formatValue: (value: number) => string
  /** Distance between ticks per view, in the unit of `t`. Without it, points are thinned by `minTickGap`. */
  tickStep?: Partial<TurnSpans>
  /** Smallest gap between tick labels, px. */
  minTickGap: number
  /** Slice text for a series with an interval but no reading at the focus, and for one with neither. */
  noReadingText?: string
  noIntervalText?: string
}

/** Where a band's focus interval lands in the slice, relative to the slice centre. */
export interface SliceTarget {
  /** Boundary offsets along the track, low to high. */
  bounds: number[]
  marker: number
}

/** One series of readings with its interval, and where its focus lands in the slice. */
export interface Band {
  key: string
  label: string
  points: ModelPoint[]
  zones: ZoneKey[]
  runs: IndexRange[]
  /** Which of `runs` the cut falls in, or -1 when the series has no interval at the focus. */
  cutRun: number
  /** How many of `runs` end before the focus. */
  runsBefore: number
  focus: FocusReading | null
  /** Index of the newest point at or before the focus, or -1 when there is none. */
  lastIndex: number
  /** The lowest and highest interval boundary anywhere in the data. */
  valueExtent: readonly [low: number, high: number]
  /** Null when the series has no interval at the focus. */
  target: SliceTarget | null
  /** Where the series sits along the thickness axis, px: the first is nearest the viewer. */
  depth: number
}

/**
 * Everything about a chart that stays put while it turns and zooms: it depends on the data, the
 * size and the options only, so it is worked out once and reused for every frame.
 */
export interface Scene {
  layout: TurnLayout
  options: FrameOptions
  basis: ScaleBasis
  slice: SliceScale
  /** Height of the slice view, with one row per series. */
  sliceHeight: number
  /** Screen position of the middle of every focus interval taken together, in the slice. */
  sliceCentre: Pt
  /** Extent of every focus interval taken together along the slice track, px. */
  sliceLength: number
  /** Time of the oldest reading of any series, where the lines start to retract from. */
  firstReadingT: number | undefined
  /** In the order given: the first band is nearest the viewer. */
  bands: Band[]
  ticks: { short: TickSet; long: TickSet }
}

/** What every mark of one frame shares, whichever series it belongs to. */
export interface FrameContext {
  scene: Scene
  tracks: TurnTracks
  scales: HistoryScales
  /** Leftward shift of the history content, px. */
  pan: number
  /** Screen x of the focus reading and of the cut just past it. */
  focusX: number
  cutX: number
  /** One pose for every series: they share both axes, so they turn as a single rigid stack. */
  pose: SlabPose
}

function valueExtent(points: ModelPoint[]): [number, number] {
  const lows = points.map((p) => p.bounds[0]!)
  const highs = points.map((p) => p.bounds[p.bounds.length - 1]!)
  return points.length > 0 ? [Math.min(...lows), Math.max(...highs)] : [0, 1]
}

interface SliceTargets {
  centreX: number
  length: number
  targets: (SliceTarget | null)[]
}

function sliceTargets(model: TurnModel, slice: SliceScale): SliceTargets {
  const edges = model.series.map((s) => (s.focus ? s.focus.bounds.map(slice.xOf) : null))
  const present = edges.flatMap((e) => (e ? [e] : []))
  if (present.length === 0) return { centreX: (slice.trackFrom + slice.trackTo) / 2, length: 0, targets: edges.map(() => null) }
  const from = Math.min(...present.map((e) => e[0]!))
  const to = Math.max(...present.map((e) => e[e.length - 1]!))
  const centreX = (from + to) / 2
  const targets = model.series.map((s, k) => {
    const bounds = edges[k]
    const value = s.focus?.value ?? null
    return bounds ? { bounds: bounds.map((x) => x - centreX), marker: value === null ? 0 : slice.xOf(value) - centreX } : null
  })
  return { centreX, length: to - centreX - (from - centreX), targets }
}

/** Series `index` of `count` along the thickness axis, so that one turn stacks them with the first on top. */
const seriesDepth = (index: number, count: number, layout: TurnLayout): number =>
  count > 1 ? layout.sliceRowGap * ((count - 1) / 2 - index) : 0

function bandOf(series: SeriesModel, focusT: number, target: SliceTarget | null, depth: number): Band {
  const { points, runs } = series
  const lastAfter = points.findIndex((p) => p.t > focusT)
  return {
    ...series,
    cutRun: series.focus ? runs.findIndex(([from, to]) => points[from]!.t <= focusT && points[to]!.t >= focusT) : -1,
    runsBefore: runs.filter(([, to]) => points[to]!.t < focusT).length,
    lastIndex: lastAfter < 0 ? points.length - 1 : lastAfter - 1,
    valueExtent: valueExtent(points),
    target,
    depth,
  }
}

function firstReadingTime(model: TurnModel): number | undefined {
  const times = model.series.flatMap((s) => s.points.filter((p) => p.value !== null).slice(0, 1).map((p) => p.t))
  return times.length > 0 ? Math.min(...times) : undefined
}

export type SceneText = Pick<FrameOptions, 'formatTick' | 'formatValue' | 'noReadingText' | 'noIntervalText'>

const relabel = (ticks: TickSet, view: 'short' | 'long', formatTick: FrameOptions['formatTick']): TickSet => ({
  ...ticks,
  labels: ticks.times.map((t) => formatTick(t, view)),
})

/** The same scene with other words. Only the tick labels are made again; nothing is recomputed from the data. */
export function withText(scene: Scene, text: SceneText): Scene {
  const { short, long } = scene.ticks
  return {
    ...scene,
    options: { ...scene.options, ...text },
    ticks: { short: relabel(short, 'short', text.formatTick), long: relabel(long, 'long', text.formatTick) },
  }
}

export function prepareScene(model: TurnModel, layout: TurnLayout, options: FrameOptions): Scene {
  const slice = sliceScale(model, layout, options.sliceDomain)
  const { centreX, length, targets } = sliceTargets(model, slice)
  const count = model.series.length
  return {
    layout,
    options,
    basis: scaleBasis(model, layout, options.spans),
    slice,
    sliceHeight: sliceStackHeight(model, layout),
    sliceCentre: { x: centreX, y: slice.barY },
    sliceLength: length,
    firstReadingT: firstReadingTime(model),
    bands: model.series.map((series, k) => bandOf(series, model.focusT, targets[k] ?? null, seriesDepth(k, count, layout))),
    ticks: { short: tickSet(model, layout, 'short', options), long: tickSet(model, layout, 'long', options) },
  }
}
