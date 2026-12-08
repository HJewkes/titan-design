// Default words for the turn chart: tick labels by period length, values to one decimal, and
// dates for the summary. All in UTC, so a story renders the same on every machine.
import { useMemo } from 'react'

import type { TurnPeriod } from './geometry/types'

/** A tick label at `x` in period `periodId`; `isFocus` marks the newest reading's tick. */
export type TurnFormatX = (x: number, periodId: string, isFocus: boolean) => string

const DAY_MS = 86_400_000
const SHORT_PERIOD_DAYS = 100
const MID_PERIOD_DAYS = 800

const dayMonth = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
})
const month = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'short' })
const year = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', year: 'numeric' })
const fullDay = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

/** Days for a few months, months for up to two years, years beyond; the focus always shows its day. */
function tickWords(x: number, span: number, isFocus: boolean): string {
  if (isFocus || span <= SHORT_PERIOD_DAYS * DAY_MS) return dayMonth.format(x)
  if (span <= MID_PERIOD_DAYS * DAY_MS) {
    const date = new Date(x)
    return date.getUTCMonth() === 0 ? year.format(x) : month.format(x)
  }
  return year.format(x)
}

const oneDecimal = (y: number): string => (Math.round(y * 10) / 10).toString()

interface Formatting {
  formatX?: TurnFormatX
  formatY?: (y: number) => string
}

/** The chart's three formatters, stable while their inputs are. */
export function useTurnFormatters(
  { formatX, formatY }: Formatting,
  periods: readonly TurnPeriod[],
  spans: readonly number[],
  focusT: number
) {
  return useMemo(() => {
    const tick = (x: number, index: number): string => {
      const id = periods[index]?.id ?? ''
      const isFocus = x === focusT
      return formatX ? formatX(x, id, isFocus) : tickWords(x, spans[index] ?? 0, isFocus)
    }
    return { tick, value: formatY ?? oneDecimal, time: (x: number) => fullDay.format(x) }
  }, [formatX, formatY, periods, spans, focusT])
}
