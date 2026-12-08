import type { ReactNode, Ref } from 'react'
import { Pressable, View, type View as ViewHandle } from 'react-native'
import { cn } from '../../utils/cn'
import { Typography } from '../ui/typography'

/** `rail`: a 60px column item with a left accent bar. `bar`: a bottom-bar cell sharing the row, accent bar on top. */
export type NavPlacement = 'rail' | 'bar'

const placementClasses: Record<
  NavPlacement,
  { item: string; accent: string; mark: string; label: string }
> = {
  rail: {
    item: 'w-[60px]',
    accent: 'left-0 top-[13px] bottom-[13px] w-[3px] rounded-r-[3px]',
    mark: 'w-[46px]',
    label: '',
  },
  // The bar centres a 20px accent over the glyph, the rail bar's length turned on its side.
  bar: {
    item: 'min-w-[44px] flex-1',
    accent: 'left-0 right-0 top-0 mx-auto h-[3px] w-[20px] rounded-b-[3px]',
    mark: 'w-full',
    label: 'max-w-full',
  },
}

export interface NavItemProps {
  /** The nav glyph (an icon from `components/icons`, rendered ~20px via `currentColor`). */
  icon: ReactNode
  /** Short label shown under the glyph (uppercased for display; used as the accessible name). */
  label: string
  /** Active category → left accent bar + accent-colored glyph, label on `text-primary`. */
  active?: boolean
  /**
   * A set is running for this category while it is NOT the active view
   * (live-elsewhere) → a quiet muted-green label tint. Ignored when `active`.
   */
  live?: boolean
  /**
   * The words appended to the accessible name while a set runs in this category and it
   * is not active ("Train, live"). Defaults to `'live'`.
   */
  liveLabel?: string
  /** Semantic `text-*` token for the active glyph (a non-text mark). Defaults to the Voltras brand. */
  accentClassName?: string
  /** Semantic `bg-*` token for the active bar. Pair it with `accentClassName`. */
  accentBarClassName?: string
  /** Where the item sits: the left rail (default) or a bottom bar. */
  placement?: NavPlacement
  /**
   * Set on an item that opens more nav (the bar's More): it is then a disclosure button with
   * this expanded state, and `active` only draws the accent, since More is never the page.
   */
  isExpanded?: boolean
  /** Ref to the pressable, so a shell can move focus back onto the item. */
  pressableRef?: Ref<ViewHandle>
  onPress?: () => void
  className?: string
}

/**
 * A category item marks the current page (`aria-current` on web, `selected` on native). An item
 * with an expanded state opens more nav: a disclosure, which is never the page itself.
 */
function navItemRoleProps(active: boolean, isExpanded: boolean | undefined) {
  if (isExpanded === undefined) {
    return {
      accessibilityState: { selected: active },
      'aria-current': active ? ('page' as const) : undefined,
    }
  }
  return {
    accessibilityState: { expanded: isExpanded },
    'aria-expanded': isExpanded,
    'aria-haspopup': 'dialog' as const,
  }
}

/**
 * Shell S2 · NavItem — one category button in the {@link SideNav}: a 20px glyph
 * over an uppercase micro-label in a 46×46 target. The button spans the full 60px
 * rail so the active **left accent bar** sits flush to the rail's edge. States:
 * active = accent bar + accent glyph over a `text-primary` label (an accent hue rarely
 * clears 4.5:1 as text in both modes); `live` (while not active) tints only the
 * label `status-success-dark` (the glyph stays dim); otherwise dim `text-tertiary`.
 *
 * The accent follows the mounting app's brand, so a Brain shell reads amber
 * throughout rather than showing a Voltras-orange active item under its own lockup.
 */
export function NavItem({
  icon,
  label,
  active = false,
  live = false,
  liveLabel = 'live',
  accentClassName = 'text-brand-primary',
  accentBarClassName = 'bg-brand-primary',
  placement = 'rail',
  isExpanded,
  pressableRef,
  onPress,
  className,
}: NavItemProps) {
  const glyphColor = active ? accentClassName : 'text-text-tertiary'
  const labelColor = active
    ? 'text-text-primary'
    : live
      ? 'text-status-live-muted'
      : 'text-text-tertiary'

  const accessibleName = live && !active ? `${label}, ${liveLabel}` : label
  const placed = placementClasses[placement]

  return (
    <Pressable
      ref={pressableRef}
      accessibilityRole="button"
      // Native reads accessibilityState but not aria-current; web is the reverse.
      {...navItemRoleProps(active, isExpanded)}
      accessibilityLabel={accessibleName}
      onPress={onPress}
      className={cn('relative h-[46px] items-center justify-center', placed.item, className)}
    >
      {active ? (
        <View
          testID="nav-item-accent"
          className={cn('absolute', placed.accent, accentBarClassName)}
        />
      ) : null}
      <View
        // optical: 3px icon-to-micro-label, below the 4px grain. The 20px glyph over an
        // 8.5px label is one stacked mark, not two siblings; 4px opens it into two. Held
        // to the specimen's `.btn { gap: 3px }` — `.storybook/lab-archive/shell/S2-sidenav/`.
        className={cn(
          'h-[46px] items-center justify-center gap-[3px] rounded-[11px]',
          placed.mark,
          glyphColor
        )}
      >
        {icon}
        <Typography
          variant="button"
          color="inherit"
          // fontSize inline, not `text-[8.5px]`: the `button` variant's `text-sm` (14px) and the
          // arbitrary `text-[8.5px]` are a same-property class conflict that the consumer's
          // Tailwind build resolved the wrong way (labels rendered ~14px on the wall). Inline
          // size wins unambiguously; className keeps weight/case/tracking.
          style={{ fontSize: 8.5, lineHeight: 11 }}
          // A bar cell can be narrower than its label; it ends in an ellipsis on one line and
          // the full label stays the accessible name. The rail keeps its wrap.
          numberOfLines={placement === 'bar' ? 1 : undefined}
          className={cn('font-bold uppercase tracking-[0.4px]', placed.label, labelColor)}
        >
          {label}
        </Typography>
      </View>
    </Pressable>
  )
}
