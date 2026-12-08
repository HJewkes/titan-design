import { pxPerUnitFor } from './scales'
import type { FrameContext, FrameOptions } from './scene'
import { tickFade, ZOOM_LABELS_IN, ZOOM_LABELS_OUT } from './timeline'
import type { Frame, TurnLayout, TurnModel, TurnState } from './types'

const TICK_LABEL_OFFSET = 16

/** The tick labels of one history view. They do not change as the chart moves; only their places do. */
export interface TickSet {
  times: number[]
  labels: string[]
  focusT: number
}

/** Every reading time of any series, newest first. */
const readingTimes = (model: TurnModel): number[] =>
  [...new Set(model.series.flatMap((s) => s.points.map((p) => p.t)))].sort((a, b) => b - a)

/** Tick times for one span: a fixed step back from the focus, or every reading thinned to keep a gap. */
function tickTimes(model: TurnModel, layout: TurnLayout, view: 'short' | 'long', options: FrameOptions): number[] {
  const { focusT } = model
  const span = options.spans[view]
  const step = options.tickStep?.[view]
  if (step) return Array.from({ length: Math.floor(span / step) + 1 }, (_, n) => focusT - n * step).reverse()
  const pxPerUnit = pxPerUnitFor(layout, span)
  const kept: number[] = []
  for (const t of readingTimes(model)) {
    if (t > focusT || t < focusT - span) continue
    const last = kept[kept.length - 1]
    if (last === undefined || (last - t) * pxPerUnit >= options.minTickGap) kept.push(t)
  }
  return kept.reverse()
}

export function tickSet(model: TurnModel, layout: TurnLayout, view: 'short' | 'long', options: FrameOptions): TickSet {
  const times = tickTimes(model, layout, view, options)
  return { times, labels: times.map((t) => options.formatTick(t, view)), focusT: model.focusT }
}

function placeTicks(set: TickSet, opacity: number, { scales, pan }: FrameContext, turn: number): Frame['ticks'] {
  return set.times.map((t, index) => ({
    x: scales.xOf(t) - pan,
    y: scales.plotBottom + TICK_LABEL_OFFSET,
    label: set.labels[index]!,
    opacity: opacity * tickFade(turn, index, set.times.length),
    strong: t === set.focusT,
  }))
}

/** Both views' labels cross-fade during the period zoom and fade out one by one during the turn. */
export function buildTicks(ctx: FrameContext, state: TurnState): Frame['ticks'] {
  const { short, long } = ctx.scene.ticks
  const shortOpacity = 1 - Math.min(1, state.zoom / ZOOM_LABELS_OUT)
  const longOpacity = Math.max(0, (state.zoom - ZOOM_LABELS_IN) / (1 - ZOOM_LABELS_IN))
  return [...placeTicks(short, shortOpacity, ctx, state.turn), ...placeTicks(long, longOpacity, ctx, state.turn)].filter(
    (tick) => tick.opacity > 0
  )
}
