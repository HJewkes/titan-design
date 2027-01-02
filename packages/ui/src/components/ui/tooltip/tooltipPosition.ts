export type TooltipPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'right'

export type PortalPosition = { top: number; left: number; transform: string }

export type TriggerRect = Pick<DOMRect, 'top' | 'left' | 'bottom' | 'right' | 'width' | 'height'>

const PORTAL_GAP = 8

/** Fixed position for a portalled tooltip; it honours only the cardinal half of a placement. */
export function portalPosition(rect: TriggerRect, placement: TooltipPlacement): PortalPosition {
  const cardinal = placement.split('-')[0] as 'top' | 'bottom' | 'left' | 'right'

  const positions: Record<string, PortalPosition> = {
    top: {
      top: rect.top - PORTAL_GAP,
      left: rect.left + rect.width / 2,
      transform: 'translate(-50%, -100%)',
    },
    bottom: {
      top: rect.bottom + PORTAL_GAP,
      left: rect.left + rect.width / 2,
      transform: 'translate(-50%, 0%)',
    },
    left: {
      top: rect.top + rect.height / 2,
      left: rect.left - PORTAL_GAP,
      transform: 'translate(-100%, -50%)',
    },
    right: {
      top: rect.top + rect.height / 2,
      left: rect.right + PORTAL_GAP,
      transform: 'translate(0%, -50%)',
    },
  }

  return positions[cardinal] ?? positions.top
}

/** Least room between a tip card and the screen's edge. */
const SCREEN_MARGIN = 8

interface Size {
  width: number
  height: number
}

export interface TipCardInput {
  anchor: TriggerRect
  card: Size
  screen: Size
  placement: TooltipPlacement
}

const within = (start: number, length: number, screen: number): number =>
  Math.max(SCREEN_MARGIN, Math.min(start, screen - SCREEN_MARGIN - length))

/** Opens before the anchor unless only the far side has room; both are measured along one axis. */
function besideAnchor(near: number, far: number, length: number, screen: number, before: boolean) {
  const start = near - PORTAL_GAP - length
  const end = far + PORTAL_GAP
  const fitsBefore = start >= SCREEN_MARGIN
  const fitsAfter = end + length <= screen - SCREEN_MARGIN
  return (before ? fitsBefore || !fitsAfter : !fitsAfter && fitsBefore) ? start : end
}

/**
 * Where a native tip card goes, in px from the screen's top left. It takes the other side of its
 * trigger when the asked one has no room, and never leaves the screen when it can fit on it.
 */
export function tipCardPosition({ anchor, card, screen, placement }: TipCardInput) {
  const [side, align] = placement.split('-')
  if (side === 'left' || side === 'right') {
    const before = side === 'left'
    const left = besideAnchor(anchor.left, anchor.right, card.width, screen.width, before)
    const top = anchor.top + (anchor.height - card.height) / 2
    return {
      left: within(left, card.width, screen.width),
      top: within(top, card.height, screen.height),
    }
  }
  const centred = anchor.left + (anchor.width - card.width) / 2
  const aligned = align === 'end' ? anchor.right - card.width : anchor.left
  const top = besideAnchor(anchor.top, anchor.bottom, card.height, screen.height, side === 'top')
  return {
    left: within(align ? aligned : centred, card.width, screen.width),
    top: within(top, card.height, screen.height),
  }
}

// The arrow is a border triangle, so it takes the same surface token as the box.
export const arrowStyles: Record<TooltipPlacement, string> = {
  top: 'bottom-0 left-1/2 -translate-x-1/2 translate-y-full border-l-transparent border-r-transparent border-b-transparent border-t-surface-overlay',
  'top-start':
    'bottom-0 left-4 translate-y-full border-l-transparent border-r-transparent border-b-transparent border-t-surface-overlay',
  'top-end':
    'bottom-0 right-4 translate-y-full border-l-transparent border-r-transparent border-b-transparent border-t-surface-overlay',
  bottom:
    'top-0 left-1/2 -translate-x-1/2 -translate-y-full border-l-transparent border-r-transparent border-t-transparent border-b-surface-overlay',
  'bottom-start':
    'top-0 left-4 -translate-y-full border-l-transparent border-r-transparent border-t-transparent border-b-surface-overlay',
  'bottom-end':
    'top-0 right-4 -translate-y-full border-l-transparent border-r-transparent border-t-transparent border-b-surface-overlay',
  left: 'right-0 top-1/2 translate-x-full -translate-y-1/2 border-t-transparent border-b-transparent border-r-transparent border-l-surface-overlay',
  right:
    'left-0 top-1/2 -translate-x-full -translate-y-1/2 border-t-transparent border-b-transparent border-l-transparent border-r-surface-overlay',
}

export const tooltipPositionStyles: Record<TooltipPlacement, string> = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  'top-start': 'bottom-full left-0 mb-2',
  'top-end': 'bottom-full right-0 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  'bottom-start': 'top-full left-0 mt-2',
  'bottom-end': 'top-full right-0 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
}
