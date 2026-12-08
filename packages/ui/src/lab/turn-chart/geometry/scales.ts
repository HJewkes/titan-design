import { clamp01, lerp } from './math'
import { DOT_RADIUS_BASE, DOT_RADIUS_PER_GAP_PX, MAX_DOT_RADIUS, SLICE_FILL } from './measured'
import type { TurnLayout, TurnModel } from './types'

const Y_PADDING = 0.08

export interface HistoryScales {
  xOf: (t: number) => number
  yOf: (value: number) => number
  pxPerUnit: number
  dotRadius: number
  plotBottom: number
}

export interface SliceScale {
  xOf: (value: number) => number
  trackFrom: number
  trackTo: number
  /** Centre line of the bar, or of the whole stack when there are several. */
  barY: number
}

/** One end of the period zoom: the scale of a history view at rest. */
interface SpanScale {
  pxPerUnit: number
  domain: readonly [low: number, high: number]
  dotRadius: number
}

/** What the history scales need that does not change while the chart moves. */
export interface ScaleBasis {
  focusT: number
  /** Screen x of the focus reading before any pan. */
  focusX: number
  plotTop: number
  plotBottom: number
  /** One per period, in the order of the period list. */
  spans: SpanScale[]
  /** The median gap between neighbouring readings, in the unit of `t`. */
  gap: number
}

const focusX = (layout: TurnLayout): number => layout.width - layout.focusInset

export const pxPerUnitFor = (layout: TurnLayout, span: number): number => focusX(layout) / span

/** Value domain of everything visible when the history shows `span` up to the focus. */
function valueDomain(model: TurnModel, layout: TurnLayout, span: number): [number, number] {
  const { focusT } = model
  const until = focusT + layout.focusInset / pxPerUnitFor(layout, span)
  const visible = model.series
    .flatMap((s) => s.points)
    .filter((p) => p.t >= focusT - span && p.t <= until)
  const values = visible.flatMap((p) => (p.value === null ? p.bounds : [...p.bounds, p.value]))
  if (values.length === 0) return [0, 1]
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = (max - min || Math.abs(max) || 1) * Y_PADDING
  return [min - pad, max + pad]
}

/** Median distance between neighbouring readings of a series, in the unit of `t`. */
function typicalGap(model: TurnModel): number {
  const gaps = model.series
    .flatMap((s) => s.points.slice(1).map((p, i) => p.t - s.points[i]!.t))
    .sort((a, b) => a - b)
  return gaps[Math.floor(gaps.length / 2)] ?? 0
}

const dotRadiusFor = (gapPx: number): number =>
  Math.min(MAX_DOT_RADIUS, DOT_RADIUS_BASE + gapPx * DOT_RADIUS_PER_GAP_PX)

function spanScale(model: TurnModel, layout: TurnLayout, span: number, gap: number): SpanScale {
  const pxPerUnit = pxPerUnitFor(layout, span)
  return {
    pxPerUnit,
    domain: valueDomain(model, layout, span),
    dotRadius: dotRadiusFor(pxPerUnit * gap),
  }
}

/** Everything about the history scales that depends only on the data, the size and the spans. */
export function scaleBasis(
  model: TurnModel,
  layout: TurnLayout,
  spans: readonly number[]
): ScaleBasis {
  const gap = typicalGap(model)
  return {
    focusT: model.focusT,
    focusX: focusX(layout),
    plotTop: layout.plotTop,
    plotBottom: layout.historyHeight - layout.axisHeight,
    spans: spans.map((span) => spanScale(model, layout, span, gap)),
    gap,
  }
}

const FALLBACK_SPAN: SpanScale = { pxPerUnit: 1, domain: [0, 1], dotRadius: DOT_RADIUS_BASE }

/** The two periods `zoom` lies between, and how far it is from the first to the second. */
function neighbours(spans: SpanScale[], zoom: number): [SpanScale, SpanScale, number] {
  const last = Math.max(0, spans.length - 1)
  const at = Math.min(last, Math.max(0, zoom))
  const index = Math.min(Math.floor(at), Math.max(0, last - 1))
  const short = spans[index] ?? FALLBACK_SPAN
  return [short, spans[index + 1] ?? short, at - index]
}

/**
 * Scales of the history view at `zoom`, a position along the period list: whole numbers are the
 * periods themselves, and in between it interpolates the two neighbours.
 */
export function scalesAt(basis: ScaleBasis, position: number): HistoryScales {
  const { focusT, plotTop, plotBottom } = basis
  const [short, long, zoom] = neighbours(basis.spans, position)
  const pxPerUnit = lerp(short.pxPerUnit, long.pxPerUnit, zoom)
  const low = lerp(short.domain[0], long.domain[0], zoom)
  const high = lerp(short.domain[1], long.domain[1], zoom)
  return {
    xOf: (t) => basis.focusX - (focusT - t) * pxPerUnit,
    yOf: (value) => plotBottom - ((value - low) / (high - low)) * (plotBottom - plotTop),
    pxPerUnit,
    dotRadius: lerp(short.dotRadius, long.dotRadius, clamp01(zoom)),
    plotBottom,
  }
}

function defaultSliceDomain(low: number, high: number): [number, number] {
  const pad = ((high - low || Math.abs(high) || 1) * (1 - SLICE_FILL)) / (2 * SLICE_FILL)
  return [low - pad, high + pad]
}

/** Height of the slice view: one row per series. */
export const sliceStackHeight = (model: TurnModel, layout: TurnLayout): number =>
  layout.sliceHeight + Math.max(0, model.series.length - 1) * layout.sliceRowGap

/** The extent that holds every series' interval at the focus. */
function focusExtent(model: TurnModel): [number, number] {
  const intervals = model.series.flatMap((s) => (s.focus ? [s.focus.bounds] : []))
  if (intervals.length === 0) return [0, 1]
  return [
    Math.min(...intervals.map((b) => b[0]!)),
    Math.max(...intervals.map((b) => b[b.length - 1]!)),
  ]
}

/** The slice's value axis, running left to right along the track and shared by every series. */
export function sliceScale(
  model: TurnModel,
  layout: TurnLayout,
  domain?: readonly [number, number]
): SliceScale {
  const [from, to] = domain ?? defaultSliceDomain(...focusExtent(model))
  const trackFrom = layout.trackInset
  const trackTo = layout.width - layout.trackInset
  return {
    xOf: (value) => trackFrom + ((value - from) / (to - from)) * (trackTo - trackFrom),
    trackFrom,
    trackTo,
    barY: sliceStackHeight(model, layout) / 2,
  }
}
