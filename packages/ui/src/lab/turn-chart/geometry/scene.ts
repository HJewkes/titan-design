import { binSeries, levelCount, outliersOf } from './bins'
import type { Pt } from './math'
import {
  scaleBasis,
  sliceScale,
  sliceStackHeight,
  type HistoryScales,
  type ScaleBasis,
  type SliceScale,
} from './scales'
import type { SlabPose } from './slab'
import { labelTicks, tickSet, type TickSet } from './ticks'
import type { TurnTracks } from './timeline'
import type {
  FocusReading,
  IndexRange,
  ModelPoint,
  SeriesModel,
  TurnLayout,
  TurnModel,
  ZoneKey,
} from './types'

export interface FrameOptions {
  /** Each period's span in the unit of `t`, shortest first. */
  spans: readonly number[]
  /** Readings further apart than this are not joined; Infinity joins all. */
  maxGap: number
  /** Value extent of the slice track. Defaults to the focus intervals padded to 80% of the track. */
  sliceDomain?: readonly [number, number]
  /** A tick label at time `t` in period `index` of the list. */
  formatTick: (t: number, index: number) => string
  formatValue: (value: number) => string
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
  /** Raw readings outside their interval, ringed at every bin level. */
  outliers: ModelPoint[]
  /** True when the points are bins rather than readings. */
  binned: boolean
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
  /** In the order given: the first band is nearest the viewer. These hold the raw readings. */
  bands: Band[]
  /** `levels[k]` is every band at bin level k; `levels[0]` is `bands`. */
  levels: Band[][]
  /** One label set per period. */
  ticks: TickSet[]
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
  if (present.length === 0)
    return {
      centreX: (slice.trackFrom + slice.trackTo) / 2,
      length: 0,
      targets: edges.map(() => null),
    }
  const from = Math.min(...present.map((e) => e[0]!))
  const to = Math.max(...present.map((e) => e[e.length - 1]!))
  const centreX = (from + to) / 2
  const targets = model.series.map((s, k) => {
    const bounds = edges[k]
    const value = s.focus?.value ?? null
    return bounds
      ? {
          bounds: bounds.map((x) => x - centreX),
          marker: value === null ? 0 : slice.xOf(value) - centreX,
        }
      : null
  })
  return { centreX, length: to - centreX - (from - centreX), targets }
}

/** Series `index` of `count` along the thickness axis, so that one turn stacks them with the first on top. */
const seriesDepth = (index: number, count: number, layout: TurnLayout): number =>
  count > 1 ? layout.sliceRowGap * ((count - 1) / 2 - index) : 0

interface BandPlace {
  target: SliceTarget | null
  depth: number
  outliers: ModelPoint[]
  binned: boolean
}

function bandOf(series: SeriesModel, focusT: number, place: BandPlace): Band {
  const { points, runs } = series
  const lastAfter = points.findIndex((p) => p.t > focusT)
  return {
    ...series,
    ...place,
    cutRun: series.focus
      ? runs.findIndex(([from, to]) => points[from]!.t <= focusT && points[to]!.t >= focusT)
      : -1,
    runsBefore: runs.filter(([, to]) => points[to]!.t < focusT).length,
    lastIndex: lastAfter < 0 ? points.length - 1 : lastAfter - 1,
    valueExtent: valueExtent(points),
  }
}

function firstReadingTime(model: TurnModel): number | undefined {
  const times = model.series.flatMap((s) =>
    s.points
      .filter((p) => p.value !== null)
      .slice(0, 1)
      .map((p) => p.t)
  )
  return times.length > 0 ? Math.min(...times) : undefined
}

export type SceneText = Pick<
  FrameOptions,
  'formatTick' | 'formatValue' | 'noReadingText' | 'noIntervalText'
>

const relabel = (
  ticks: TickSet,
  index: number,
  formatTick: FrameOptions['formatTick']
): TickSet => ({
  ...ticks,
  ...labelTicks(ticks.allTimes, (t) => formatTick(t, index)),
})

/** The same scene with other words. Only the tick labels are made again; nothing is recomputed from the data. */
export function withText(scene: Scene, text: SceneText): Scene {
  return {
    ...scene,
    options: { ...scene.options, ...text },
    ticks: scene.ticks.map((set, index) => relabel(set, index, text.formatTick)),
  }
}

/** Every band at every bin level that can be drawn: level 0 is the readings themselves. */
function bandLevels(
  model: TurnModel,
  basis: ScaleBasis,
  targets: (SliceTarget | null)[],
  layout: TurnLayout,
  maxGap: number
): Band[][] {
  const leastPx = Math.min(...basis.spans.map((s) => s.pxPerUnit))
  const count = levelCount(basis.gap, Number.isFinite(leastPx) ? leastPx : 1)
  const outliers = model.series.map(outliersOf)
  return Array.from({ length: count }, (_, level) =>
    model.series.map((series, k) =>
      bandOf(binSeries(series, level, basis.gap, model.focusT, maxGap), model.focusT, {
        target: targets[k] ?? null,
        depth: seriesDepth(k, model.series.length, layout),
        outliers: outliers[k]!,
        binned: level > 0,
      })
    )
  )
}

export function prepareScene(model: TurnModel, layout: TurnLayout, options: FrameOptions): Scene {
  const slice = sliceScale(model, layout, options.sliceDomain)
  const { centreX, length, targets } = sliceTargets(model, slice)
  const basis = scaleBasis(model, layout, options.spans)
  const levels = bandLevels(model, basis, targets, layout, options.maxGap)
  return {
    layout,
    options,
    basis,
    slice,
    sliceHeight: sliceStackHeight(model, layout),
    sliceCentre: { x: centreX, y: slice.barY },
    sliceLength: length,
    firstReadingT: firstReadingTime(model),
    bands: levels[0]!,
    levels,
    ticks: options.spans.map((span, index) => tickSet(model, layout, index, span, options)),
  }
}
