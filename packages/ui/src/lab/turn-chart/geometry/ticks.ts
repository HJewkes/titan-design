import { scaleUtc } from 'd3-scale'

import { thinLabels } from '../../../components/ui/charts/kit/thinMath'
import { pxPerUnitFor } from './scales'
import type { FrameContext, FrameOptions } from './scene'
import { tickFade, ZOOM_LABELS_IN, ZOOM_LABELS_OUT } from './timeline'
import type { Frame, TurnLayout, TurnModel, TurnState } from './types'

const TICK_LABEL_OFFSET = 16
/** Roughly one calendar tick per this many px before thinning. */
const TICK_SPACING_PX = 80
/** A label fades out over this many px as it nears the left edge, instead of being cut in half. */
const EDGE_FADE_FROM = 16
const EDGE_FADE_TO = 32

/** The tick labels of one history view. They do not change as the chart moves; only their places do. */
export interface TickSet {
  times: number[]
  labels: string[]
  /** Every tick time before repeated labels were dropped, so new words can be applied again. */
  allTimes: number[]
  focusT: number
}

/**
 * Calendar tick times for one period (days, weeks, months or years, whichever d3's UTC scale picks
 * for the span), ending on the focus. Thinned with the kit's rule, which keeps the first and the
 * last, so the focus is always labelled and the tick nearest it drops out instead.
 */
function tickTimes(
  model: TurnModel,
  layout: TurnLayout,
  span: number,
  options: FrameOptions
): number[] {
  const { focusT } = model
  const pxPerUnit = pxPerUnitFor(layout, span)
  const count = Math.max(2, Math.round((span * pxPerUnit) / TICK_SPACING_PX))
  const calendar = scaleUtc()
    .domain([focusT - span, focusT])
    .ticks(count)
    .map((d) => d.getTime())
    .filter((t) => t < focusT)
  return thinLabels([...calendar, focusT], (t) => t * pxPerUnit, options.minTickGap)
}

export function tickSet(
  model: TurnModel,
  layout: TurnLayout,
  index: number,
  span: number,
  options: FrameOptions
): TickSet {
  const times = tickTimes(model, layout, span, options)
  return {
    ...labelTicks(times, (t) => options.formatTick(t, index)),
    allTimes: times,
    focusT: model.focusT,
  }
}

function placeTicks(
  set: TickSet,
  opacity: number,
  { scales, pan }: FrameContext,
  turn: number
): Frame['ticks'] {
  return set.times.map((t, index) => ({
    x: scales.xOf(t) - pan,
    y: scales.plotBottom + TICK_LABEL_OFFSET,
    label: set.labels[index]!,
    opacity: opacity * tickFade(turn, index, set.times.length) * edgeFade(scales.xOf(t) - pan),
    strong: t === set.focusT,
  }))
}

const edgeFade = (x: number): number =>
  Math.min(1, Math.max(0, (x - EDGE_FADE_FROM) / (EDGE_FADE_TO - EDGE_FADE_FROM)))

/**
 * Labels for a tick set. A tick whose label repeats the next one's (a calendar day beside the
 * focus on that same day) is dropped, as LineChart drops repeated axis labels.
 */
export function labelTicks(
  times: readonly number[],
  format: (t: number) => string
): Pick<TickSet, 'times' | 'labels'> {
  const labels = times.map(format)
  const keep = labels.map((label, i) => label !== labels[i + 1])
  return { times: times.filter((_, i) => keep[i]), labels: labels.filter((_, i) => keep[i]) }
}

/** How much of each period's labels shows at `zoom`: neighbours cross-fade during the zoom. */
function periodOpacity(index: number, zoom: number): number {
  const from = Math.floor(zoom)
  const along = zoom - from
  if (index === from) return 1 - Math.min(1, along / ZOOM_LABELS_OUT)
  if (index === from + 1) return Math.max(0, (along - ZOOM_LABELS_IN) / (1 - ZOOM_LABELS_IN))
  return 0
}

/** Every period's labels at its opacity; they fade out one by one during the turn. */
export function buildTicks(ctx: FrameContext, state: TurnState): Frame['ticks'] {
  const sets = ctx.scene.ticks
  const zoom = Math.min(Math.max(0, state.zoom), Math.max(0, sets.length - 1))
  return sets
    .flatMap((set, index) => placeTicks(set, periodOpacity(index, zoom), ctx, state.turn))
    .filter((tick) => tick.opacity > 0)
}
