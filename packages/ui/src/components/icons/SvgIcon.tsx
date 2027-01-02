import { Svg, Title } from '../../utils/svg'
import type { ReactNode } from 'react'

export interface IconProps {
  /** Rendered width/height in px (viewBox is fixed 24×24). */
  size?: number
  /** Stroke color (or fill, for solid icons). Defaults to `currentColor` so a wrapper's text token drives it. */
  color?: string
  /** Stroke width for outline icons. */
  strokeWidth?: number
  /** Fill color; defaults to `none` (outline). */
  fill?: string
  /** Accessible title — sets `role="img"` + `<title>`. Omit for a decorative icon (hidden from AT). */
  title?: string
}

export interface SvgIconProps extends IconProps {
  children: ReactNode
}

/**
 * Base SVG wrapper for the titan icon set — a 24×24 svg with the shared
 * accessibility contract (titled → `role="img"` + `<title>`; untitled →
 * `aria-hidden`) and `currentColor` inheritance. Icons pass their paths as
 * children plus their stroke/fill defaults. Native text does not pass its colour down, so an
 * icon there takes the primary text colour unless given `color`.
 */
/** Every icon is drawn in this box; a chart scaling an icon's path reads it from here. */
export const ICON_VIEWBOX = 24

export function SvgIcon({
  size = 24,
  color = 'currentColor',
  strokeWidth = 2,
  fill = 'none',
  title,
  children,
}: SvgIconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${String(ICON_VIEWBOX)} ${String(ICON_VIEWBOX)}`}
      fill={fill}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
    >
      {title ? <Title>{title}</Title> : null}
      {children}
    </Svg>
  )
}
