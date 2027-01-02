// The native half of TooltipParts. There is no document to portal into, so Tooltip opens in place,
// and a native bundle never reaches react-dom.
import type { TooltipPortalProps } from './TooltipParts'

export const canPortal = false

export function TooltipPortal(_props: TooltipPortalProps) {
  return null
}
