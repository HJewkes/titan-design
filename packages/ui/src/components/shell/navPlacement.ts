import { primitiveBreakpoints } from '../../theme/tokens/primitives'
import type { NavPlacement } from './NavItem'

/**
 * The nav's placement for a window `width`: a bottom bar below titan's `sm` edge (a phone),
 * the left rail from it. A width of 0 is a window not measured yet (jsdom, a server render),
 * which keeps the rail every wider layout has always drawn.
 */
export function navPlacementForWidth(width: number): NavPlacement {
  return width > 0 && width < primitiveBreakpoints.sm ? 'bar' : 'rail'
}
