import { EDGE_INSET } from './measured'
import type { TurnLayout } from './types'

const MIN_FOCUS_INSET = 22
const MIN_TRACK_INSET = 12

export interface TurnSizes {
  historyHeight?: number
  sliceHeight?: number
  barThickness?: number
  sliceRowGap?: number
}

/** The fixed geometry of a chart `width` px wide. */
export function layoutFor(
  width: number,
  { historyHeight = 220, sliceHeight = 88, barThickness = 18, sliceRowGap = 66 }: TurnSizes = {}
): TurnLayout {
  return {
    width,
    historyHeight,
    sliceHeight,
    barThickness,
    focusInset: Math.max(MIN_FOCUS_INSET, width * EDGE_INSET),
    plotTop: 8,
    axisHeight: 38,
    trackInset: Math.max(MIN_TRACK_INSET, width * EDGE_INSET),
    sliceRowGap,
  }
}
