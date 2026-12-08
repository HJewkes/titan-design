import type { Pt } from './math'

/** One reading with its interval. `y: null` means no observation, for example a projection. */
export interface IntervalPoint {
  x: number | Date
  y: number | null
  low: number
  high: number
  /** Optional nested interval, for example 50% inside 90%. Both or neither. */
  innerLow?: number
  innerHigh?: number
}

/** A period id, or `'reading'` for the single view. */
export type TurnView = string

export const READING_VIEW = 'reading'

/** One history view: how far back from the focus it shows. */
export interface TurnPeriod {
  id: string
  /** Read out in the summary. */
  label: string
  /** In the unit of `x` (ms for dates); `'all'` runs from the first reading to the focus. */
  span: number | 'all'
}

export type ZoneKey = 'lower' | 'inner' | 'upper'

export interface ModelPoint {
  t: number
  value: number | null
  /** Interval boundaries, low to high. Two entries without a nested interval, four with one. */
  bounds: number[]
}

/** One named series of readings. Several can share a chart; the first is drawn in front and ends as the top bar. */
export interface TurnSeries {
  id: string
  /** Name shown beside its bar and read out in the summary. */
  label: string
  points: readonly IntervalPoint[]
}

export interface FocusReading {
  value: number | null
  bounds: number[]
}

/** Inclusive range of point indices. */
export type IndexRange = readonly [from: number, to: number]

export interface SeriesModel {
  key: string
  label: string
  points: ModelPoint[]
  zones: ZoneKey[]
  /** Readings close enough to be joined; the band and the line break between runs. */
  runs: IndexRange[]
  /** The interval and reading at the focus time, or null when the series has no interval there. */
  focus: FocusReading | null
}

export interface TurnModel {
  series: SeriesModel[]
  /** The time every series is cut at, and the one the slice shows. */
  focusT: number
}

export interface TurnLayout {
  width: number
  historyHeight: number
  sliceHeight: number
  /** Thickness of the slab, which is also the thickness of the slice bar. */
  barThickness: number
  /** Distance from the right edge to the focus point in the history views. */
  focusInset: number
  plotTop: number
  /** Height kept under the plot for tick labels. */
  axisHeight: number
  /** Gap from each edge to the slice track. */
  trackInset: number
  /** Distance between the centre lines of stacked slice bars, which is also how far apart the slabs sit in depth. */
  sliceRowGap: number
}

export interface TurnState {
  /** 0 is history, 1 is the slice. */
  turn: number
  /** Position along the period list: 0 is the first (shortest) period, 1 the next, and so on. */
  zoom: number
}

export type PathCommand =
  | readonly ['M', number, number]
  | readonly ['L', number, number]
  | readonly ['C', number, number, number, number, number, number]
  | readonly ['Z']

export type PathData = PathCommand[]

export interface ZoneShape {
  zone: ZoneKey
  path: PathData
}

/** Column-major 2x3 affine matrix, the same order as SVG's `matrix(a b c d e f)`. */
export type Affine = readonly [a: number, b: number, c: number, d: number, e: number, f: number]

export interface FaceSegment {
  zone: ZoneKey
  /** Extent along the face's value axis, relative to its centre. */
  from: number
  to: number
}

/** One unbroken stretch of a series' slab. */
export interface BodyRun {
  zones: ZoneShape[]
  walls: PathData[]
  /** The newest end of a stretch that stops before the cut, seen once the slab turns. */
  end: ZoneShape[]
}

export interface SliceLabel {
  x: number
  y: number
  text: string
  role: 'low' | 'high' | 'value' | 'name' | 'note'
  anchor: 'start' | 'middle' | 'end'
}

/** Every mark of one series. */
export interface SeriesFrame {
  key: string
  body: {
    /** Oldest first, which is also back to front once the slab turns. */
    runs: BodyRun[]
    /** 0 is unshaded, 1 is fully dark. */
    shade: number
    wallShade: number
    endShade: number
    /** Fade along the time axis: opacity at the far (oldest) end and at the cut. */
    fade: { from: Pt; to: Pt; far: number; near: number }
  }
  tail: { zones: ZoneShape[]; opacity: number }
  /** The band's low and high boundary as lines, drawn over every fill while several bands lie flat. */
  edges: { paths: PathData[]; opacity: number }
  face: {
    visible: boolean
    /** Maps face coordinates (x along the value axis, y across the thickness, both px) to screen. */
    matrix: Affine
    /** Half the face's extent across the thickness, px. */
    half: number
    /** Empty when the series has no interval at the focus. */
    segments: FaceSegment[]
    /** Track pieces outside the interval, along the same axis. */
    caps: { from: number; to: number }[]
    capOpacity: number
    /** Rounding of the bar ends, 0 (square) to 1 (fully round). */
    radius: number
    shade: number
  }
  /** `dotOpacity` fades the dots out where readings are closer than a few px. */
  line: {
    path: PathData
    dots: { x: number; y: number; r: number; outside: boolean }[]
    dotOpacity: number
  }
  /** `grow` runs from the reading's dot (0) to the slice marker (1); `halo` is the dot's soft ring. */
  marker: { x: number; y: number; r: number; grow: number; halo: number }
  sliceLabels: { opacity: number; items: SliceLabel[] }
}

export interface Frame {
  width: number
  height: number
  /** True once the slabs have started to turn, when a nearer slab must cover what lies behind it. */
  turning: boolean
  /** 0 while several bands lie flat and are drawn see-through, 1 once they are solid. */
  solid: number
  /** In the order given: the first series is nearest the viewer and ends as the top bar. */
  series: SeriesFrame[]
  ticks: { x: number; y: number; label: string; opacity: number; strong: boolean }[]
}
