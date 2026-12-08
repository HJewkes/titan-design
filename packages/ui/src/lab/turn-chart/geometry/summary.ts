import type { SeriesModel, TurnModel } from './types'

export interface SummaryFormat {
  formatValue: (value: number) => string
  formatTime: (t: number) => string
}

function intervalWords(bounds: number[], f: SummaryFormat): string {
  const outer = `interval ${f.formatValue(bounds[0]!)} to ${f.formatValue(bounds[bounds.length - 1]!)}`
  if (bounds.length < 4) return outer
  return `${outer}, inner interval ${f.formatValue(bounds[1]!)} to ${f.formatValue(bounds[2]!)}`
}

function focusWords(series: SeriesModel, focusT: number, f: SummaryFormat): string {
  if (series.points.length === 0) return 'No data.'
  if (!series.focus) return `${f.formatTime(focusT)}: no interval.`
  const value =
    series.focus.value === null ? 'no value' : `value ${f.formatValue(series.focus.value)}`
  return `${f.formatTime(focusT)}: ${value}, ${intervalWords(series.focus.bounds, f)}.`
}

function historyWords(series: SeriesModel, focusT: number, span: number, f: SummaryFormat): string {
  const shown = series.points.filter(
    (p) => p.t >= focusT - span && p.t <= focusT && p.value !== null
  )
  const first = shown[0]
  const last = shown[shown.length - 1]
  if (!first || !last) return focusWords(series, focusT, f)
  const values = shown.map((p) => p.value!)
  const outside = shown.filter(
    (p) => p.value! < p.bounds[0]! || p.value! > p.bounds[p.bounds.length - 1]!
  ).length
  const range = `Values from ${f.formatValue(Math.min(...values))} to ${f.formatValue(Math.max(...values))}`
  const outsideWords =
    outside === 0 ? 'all inside their interval' : `${String(outside)} outside their interval`
  const lead = `${String(shown.length)} readings, ${f.formatTime(first.t)} to ${f.formatTime(last.t)}`
  return `${lead}. ${range}, ${outsideWords}. Latest, ${focusWords(series, focusT, f)}`
}

/** The chart in words, for assistive technology and for the visible caption. Each series is named when there are several. */
/**
 * `span` is the period shown, in the unit of `t`, or null for the single view. Each series is named
 * when there are several.
 */
export function summarizeTurnChart(
  model: TurnModel,
  span: number | null,
  f: SummaryFormat
): string {
  const words = (series: SeriesModel): string =>
    span === null
      ? focusWords(series, model.focusT, f)
      : historyWords(series, model.focusT, span, f)
  const [only] = model.series
  if (!only) return 'No data.'
  const lead = span === null ? 'Single reading. ' : ''
  if (model.series.length === 1) return lead + words(only)
  return lead + model.series.map((series) => `${series.label}: ${words(series)}`).join(' ')
}
