// The lab turn chart (TD-1203): a line with nested interval bands that zooms between periods and
// turns into a single-reading bar. Geometry is the prototype's, colour and type are titan's, and
// it renders through react-native-svg. Not exported; see ROUND-0.md for the proposed API.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Text, View, type ViewProps } from 'react-native'

import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import type { ColorToken } from '../../theme/resolve-color'
import { useSurface } from '../../theme/surface-context'
import { Skeleton } from '../../components/ui/skeleton'
import { frameAt } from './geometry/frame'
import { layoutFor } from './geometry/layout'
import { buildModel, resolveSpans, sameData, samePeriods } from './geometry/model'
import { prepareScene, withText } from './geometry/scene'
import { summarizeTurnChart } from './geometry/summary'
import { READING_VIEW, type TurnPeriod, type TurnSeries, type TurnView } from './geometry/types'
import { useTurnFormatters, type TurnFormatX } from './turnChartFormat'
import { turnPalette, type ZoneTone } from './turnChartPalette'
import { TurnChartSvg } from './TurnChartSvg'
import { useTurnDrag, useTurnKeys, viewOrder } from './useTurnInput'
import { useTurnMotion } from './useTurnMotion'

export interface LabTurnSeries extends TurnSeries {
  color?: ColorToken
}

export interface TurnChartProps extends ViewProps {
  series: LabTurnSeries[]
  /** Shortest first. The keyboard steps from the last (longest) to the first, then to the single view. */
  periods: TurnPeriod[]
  /** Controlled view: a period id or `'reading'`. */
  view?: TurnView
  /** Uncontrolled starting view; defaults to the longest period. */
  defaultView?: TurnView
  onViewChange?: (view: TurnView) => void
  width: number
  metricLabel: string
  /** History height; the single view's height follows from its rows. */
  height?: number
  focus?: number | Date
  maxGap?: number
  formatY?: (y: number) => string
  formatX?: TurnFormatX
  /** False: every change cuts, for visual baselines. */
  animate?: boolean
  /** The chart came to rest on a view. */
  onTurnEnd?: (view: TurnView) => void
  isLoading?: boolean
  emptyState?: ReactNode
  /** Lab tool: the zone colouring to show. */
  tone?: ZoneTone
  /** Lab tool: hold the turn at this position, 0 history to 1 the single view. */
  progress?: number
  /** Lab tool: playback rate. */
  speed?: number
}

/** The input as first given, for as long as what arrives holds the same content. */
function useStable<T>(value: T, same: (a: T, b: T) => boolean): T {
  const [kept, setKept] = useState(value)
  if (kept === value || same(kept, value)) return kept
  setKept(value)
  return value
}

function useViewState(props: TurnChartProps, periods: TurnPeriod[]) {
  const longest = periods[periods.length - 1]?.id ?? READING_VIEW
  const [own, setOwn] = useState<TurnView>(props.defaultView ?? longest)
  const view = props.view ?? own
  const controlled = props.view !== undefined
  const { onViewChange } = props
  const request = (next: TurnView) => {
    if (!controlled) setOwn(next)
    onViewChange?.(next)
  }
  const lastHistory = useRef(view === READING_VIEW ? longest : view)
  useEffect(() => {
    if (view !== READING_VIEW) lastHistory.current = view
  }, [view])
  const interactive = controlled ? onViewChange !== undefined : true
  return { view, request, lastHistory, interactive }
}

function useTurnScene(props: TurnChartProps, series: LabTurnSeries[], periods: TurnPeriod[]) {
  const { focus, maxGap, width, height } = props
  const focusT = focus instanceof Date ? focus.getTime() : focus
  const model = useMemo(
    () => buildModel(series, { focus: focusT, maxGap }),
    [series, focusT, maxGap]
  )
  const spans = useMemo(() => resolveSpans(periods, model), [periods, model])
  const layout = useMemo(() => layoutFor(width, { historyHeight: height }), [width, height])
  const drawn = useMemo(
    () =>
      prepareScene(model, layout, {
        spans,
        maxGap: maxGap ?? Infinity,
        minTickGap: 48,
        formatTick: String,
        formatValue: String,
      }),
    [model, layout, spans, maxGap]
  )
  const format = useTurnFormatters(props, periods, spans, model.focusT)
  const scene = useMemo(
    () => withText(drawn, { formatTick: format.tick, formatValue: format.value }),
    [drawn, format.tick, format.value]
  )
  return { model, spans, scene, format }
}

const HIDDEN = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  opacity: 0,
} as const

function TurnChartBody(props: TurnChartProps & { series: LabTurnSeries[]; periods: TurnPeriod[] }) {
  const { series, periods, width, metricLabel, progress, speed = 1, tone = 'titan' } = props
  const { view, request, lastHistory, interactive } = useViewState(props, periods)
  const { model, spans, scene, format } = useTurnScene(props, series, periods)
  const reduced = usePrefersReducedMotion() || props.animate === false
  const ids = periods.map((p) => p.id)
  const shownPeriod = Math.max(0, ids.indexOf(view === READING_VIEW ? lastHistory.current : view))
  const goal = useMemo(
    () => ({ turn: view === READING_VIEW ? 1 : 0, zoom: shownPeriod }),
    [view, shownPeriod]
  )
  const { state, scrubTo, release } = useTurnMotion(goal, { speed, instant: reduced, progress })
  const turn = reduced ? Math.round(state.turn) : state.turn
  const frame = useMemo(() => frameAt(scene, { turn, zoom: state.zoom }), [scene, turn, state.zoom])
  const surface = useSurface()
  const colors = series.map((s) => s.color)
  const palette = useMemo(
    () => turnPalette({ mode: surface.mode, level: surface.level, colors, tone }),
    // The colour list is compared by content, so an inline `series` costs nothing here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [surface.mode, surface.level, colors.join('|'), tone]
  )
  const span = view === READING_VIEW ? null : (spans[shownPeriod] ?? null)
  const summary = useMemo(
    () => summarizeTurnChart(model, span, { formatValue: format.value, formatTime: format.time }),
    [model, span, format.value, format.time]
  )
  useTurnEnd(props.onTurnEnd, view, state, goal)
  const onKeyDown = useTurnKeys(viewOrder(ids), view, interactive ? request : undefined)
  const drag = useTurnDrag({
    enabled: interactive && progress === undefined,
    width,
    turn: state.turn,
    scrubTo,
    onRelease: (at) => {
      release()
      request(at >= 0.5 ? READING_VIEW : lastHistory.current)
    },
  })
  return (
    <View
      role="group"
      aria-label={`${metricLabel}. ${summary}`}
      focusable={interactive}
      // @ts-expect-error react-native-web forwards onKeyDown; React Native's types do not list it.
      onKeyDown={interactive ? onKeyDown : undefined}
      testID="turn-chart"
      {...drag.handlers}
      style={[{ width, height: frame.height, overflow: 'hidden' }, props.style]}
    >
      <View aria-hidden>
        <TurnChartSvg frame={frame} palette={palette} />
      </View>
      <Text aria-live="polite" style={HIDDEN}>
        {summary}
      </Text>
    </View>
  )
}

/** Calls `onTurnEnd` once each time the chart comes to rest on the view it was asked for. */
function useTurnEnd(
  onTurnEnd: ((view: TurnView) => void) | undefined,
  view: TurnView,
  state: { turn: number; zoom: number },
  goal: { turn: number; zoom: number }
) {
  const settled = state.turn === goal.turn && state.zoom === goal.zoom
  useEffect(() => {
    if (settled) onTurnEnd?.(view)
    // Fires on arrival only; a new callback identity is not an arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled, view])
}

/** A placeholder of the history's size, named in a sentence, as LineChart's. */
function TurnChartEmpty({ width, height = 220, metricLabel, emptyState }: TurnChartProps) {
  return (
    <View
      role="img"
      aria-label={`${metricLabel}: no readings yet.`}
      testID="turn-chart-empty"
      className="items-center justify-center"
      style={{ width, height }}
    >
      {emptyState ?? <Text className="font-body text-sm text-text-secondary">No readings yet</Text>}
    </View>
  )
}

export function TurnChart(props: TurnChartProps) {
  const series = useStable(props.series, sameData) as LabTurnSeries[]
  const periods = useStable(props.periods, samePeriods)
  if (props.isLoading) {
    return (
      <Skeleton
        testID="turn-chart-loading"
        variant="rounded"
        accessibilityLabel={`Loading ${props.metricLabel}`}
        style={{ width: props.width, height: props.height ?? 220 }}
      />
    )
  }
  if (series.every((s) => s.points.length === 0)) return <TurnChartEmpty {...props} />
  return <TurnChartBody {...props} series={series} periods={periods} />
}
