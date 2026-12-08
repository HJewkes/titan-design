import { useState, type ReactNode } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { cn } from '../../utils/cn'
import { NavItem, type NavPlacement } from './NavItem'
import { NavMore } from './NavMore'
import { splitNavOverflow } from './navOverflow'

export interface SideNavItem {
  /** Stable category key — matches `activeKey` / `liveKey`. */
  key: string
  /** Micro-label shown under the glyph. */
  label: string
  /** The glyph node (rendered ~20px via `currentColor`). */
  icon: ReactNode
  /** Keeps the item in the phone bottom bar whatever its position, when the rest overflow to More. */
  pinned?: boolean
}

export interface SideNavProps {
  /** Category items, top → bottom. The app owns its own categories. */
  items: SideNavItem[]
  /** Key of the active category. */
  activeKey: string
  /** Called with the tapped item's key. */
  onNavigate?: (key: string) => void
  /**
   * Key of a category with live activity while it is NOT active (e.g. a set
   * running off its view) → a quiet green cue on that item's label.
   */
  liveKey?: string | null
  /** Semantic `text-*` token for the active item's glyph. Defaults to the Voltras brand. */
  accentClassName?: string
  /** Semantic `bg-*` token for the active bar. Pair it with `accentClassName`. */
  accentBarClassName?: string
  /**
   * `rail` (default): the 60px left column. `bar`: a full-width bottom row whose items share
   * the width, padded clear of the device's bottom safe area. `AppShell` picks it by width.
   */
  placement?: NavPlacement
  /** Accessible name of the navigation landmark. Defaults to `'Primary'`. */
  accessibilityLabel?: string
  className?: string
}

const placementClasses: Record<NavPlacement, string> = {
  rail: 'w-[60px] items-center gap-1.5 border-r py-inset-md',
  // env() is the iOS home-indicator inset; it reads 0 where the page has no `viewport-fit=cover`.
  bar: 'w-full flex-row border-t pb-[env(safe-area-inset-bottom)]',
}

const isPinned = (item: SideNavItem) => item.pinned === true

/** The bar's split for the window width; an unmeasured window (0) keeps every item in the bar. */
function useBarSplit(items: SideNavItem[], placement: NavPlacement) {
  const { width } = useWindowDimensions()
  if (placement !== 'bar' || width === 0) return { inBar: items, inMore: [] }
  return splitNavOverflow(items, width, isPinned)
}

/**
 * Shell S2 · SideNav — the persistent 60px left rail that switches the main
 * viewport between an app's categories. Presentational: it renders `items` and
 * reports taps via `onNavigate`; the app owns its categories, routing, and which
 * key is `live`. Active item shows a left accent bar in the app's brand accent;
 * `liveKey` (when not the active view) tints that item's label a muted green.
 * Fixed 60px at every width — labels sit under the glyph, so they never change
 * the rail width. `placement="bar"` lays the same items out as a phone bottom bar.
 */
export function SideNav({
  items,
  activeKey,
  onNavigate,
  liveKey = null,
  accentClassName,
  accentBarClassName,
  placement = 'rail',
  accessibilityLabel = 'Primary',
  className,
}: SideNavProps) {
  const { inBar, inMore } = useBarSplit(items, placement)
  const [barHeight, setBarHeight] = useState(0)
  return (
    <View
      role="navigation"
      accessibilityLabel={accessibilityLabel}
      className={cn('border-hairline bg-background-base', placementClasses[placement], className)}
      onLayout={inMore.length > 0 ? (e) => setBarHeight(e.nativeEvent.layout.height) : undefined}
    >
      {inBar.map((item) => (
        <NavItem
          key={item.key}
          icon={item.icon}
          label={item.label}
          active={item.key === activeKey}
          live={item.key === liveKey && item.key !== activeKey}
          accentClassName={accentClassName}
          accentBarClassName={accentBarClassName}
          placement={placement}
          onPress={() => onNavigate?.(item.key)}
        />
      ))}
      {inMore.length > 0 ? (
        <NavMore
          items={inMore}
          activeKey={activeKey}
          liveKey={liveKey}
          accentClassName={accentClassName}
          accentBarClassName={accentBarClassName}
          bottomInset={barHeight}
          onNavigate={onNavigate}
        />
      ) : null}
    </View>
  )
}
