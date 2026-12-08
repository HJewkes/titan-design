// The keyboard and the drag. The chart never changes its own view; both only ask, through
// `onViewChange`, and a page that ignores the ask gets a chart that stays put.
import { useRef, useState } from 'react'
import type { GestureResponderEvent } from 'react-native'

import { READING_VIEW, type TurnView } from './geometry/types'

/** Share of the width a drag must cover to scrub the whole turn. */
const DRAG_TRAVEL = 0.9
const DRAG_SLOP_PX = 6

/** Longest period first, then each closer one, then the single view: Right steps closer. */
export const viewOrder = (periodIds: readonly string[]): TurnView[] => [
  ...[...periodIds].reverse(),
  READING_VIEW,
]

interface KeyEventLike {
  key?: string
  nativeEvent?: { key?: string }
  preventDefault?: () => void
}

/** Arrow keys step through the views, Home shows the longest period and End the single view. */
export function useTurnKeys(
  order: readonly TurnView[],
  view: TurnView,
  onViewChange: ((view: TurnView) => void) | undefined
) {
  return (event: KeyEventLike) => {
    if (!onViewChange) return
    const at = Math.max(0, order.indexOf(view))
    const go = (index: number) => {
      const next = order[Math.min(order.length - 1, Math.max(0, index))]
      if (next !== undefined && next !== view) onViewChange(next)
    }
    const actions: Record<string, () => void> = {
      ArrowRight: () => go(at + 1),
      ArrowUp: () => go(at + 1),
      ArrowLeft: () => go(at - 1),
      ArrowDown: () => go(at - 1),
      Home: () => go(0),
      End: () => go(order.length - 1),
    }
    const action = actions[event.key ?? event.nativeEvent?.key ?? '']
    if (!action) return
    event.preventDefault?.()
    action()
  }
}

export interface TurnDragOptions {
  enabled: boolean
  width: number
  /** The turn position now, 0 to 1. */
  turn: number
  scrubTo: (turn: number) => void
  /** Called when a drag that moved the chart ends, with where it was let go. */
  onRelease: (turn: number) => void
}

interface DragStart {
  x: number
  y: number
  turn: number
}

/**
 * Dragging sideways scrubs the turn, through the responder system so it works on native too. A
 * vertical move is left to the page's scroll. Handlers are made each render, so they always see
 * the current turn; the gesture's start lives in a ref that only they read.
 */
export function useTurnDrag({ enabled, width, turn, scrubTo, onRelease }: TurnDragOptions) {
  const start = useRef<DragStart>({ x: 0, y: 0, turn: 0 })
  const [dragging, setDragging] = useState(false)
  const end = () => {
    setDragging(false)
    onRelease(turn)
  }
  const handlers = {
    onStartShouldSetResponder: (e: GestureResponderEvent) => {
      start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, turn }
      return false
    },
    onMoveShouldSetResponder: (e: GestureResponderEvent) => {
      const dx = e.nativeEvent.pageX - start.current.x
      const dy = e.nativeEvent.pageY - start.current.y
      return enabled && Math.abs(dx) > DRAG_SLOP_PX && Math.abs(dx) > Math.abs(dy)
    },
    onResponderGrant: () => {
      start.current.turn = turn
      setDragging(true)
    },
    onResponderMove: (e: GestureResponderEvent) => {
      scrubTo(start.current.turn - (e.nativeEvent.pageX - start.current.x) / (width * DRAG_TRAVEL))
    },
    onResponderTerminationRequest: () => false,
    onResponderRelease: end,
    onResponderTerminate: end,
  }
  return { dragging, handlers }
}
