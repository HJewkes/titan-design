import { SvgIcon, type IconProps } from './SvgIcon'
import { StrokePaths } from './statusIcons'

/** Three lucide `<circle r="1" />` dots at x 5, 12 and 19 as path data, for StrokePaths. */
const DOT_PATHS = [
  'M5 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2Z',
  'M12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2Z',
  'M19 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2Z',
]

/** Horizontal ellipsis glyph (mirrors lucide-react `Ellipsis`): the phone nav's More. */
export function EllipsisIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <StrokePaths paths={DOT_PATHS} />
    </SvgIcon>
  )
}
