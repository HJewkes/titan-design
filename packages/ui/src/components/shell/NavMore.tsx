import { useEffect, useRef, useState, type RefObject } from 'react'
import { ScrollView, View, useWindowDimensions, type View as ViewHandle } from 'react-native'
import { EllipsisIcon } from '../icons'
import { Drawer } from '../ui/drawer'
import { NavItem } from './NavItem'
import { type SideNavItem } from './sideNavItem'
import { overflowRows } from './navOverflow'

/** The drawer never grows past this share of the window; more rows scroll inside it. */
const MAX_DRAWER_SHARE = 0.5

/** Props for {@link NavMore}; `SideNav` fills them from its own when the bar overflows. */
export interface NavMoreProps {
  /** The items that did not fit the bar, in nav order. */
  items: SideNavItem[]
  /** Key of the active category; when it is in `items`, More carries the accent. */
  activeKey: string
  /** Key of a category with live activity while not active. */
  liveKey?: string | null
  /** Semantic `text-*` token for the active glyph. */
  accentClassName?: string
  /** Semantic `bg-*` token for the active bar. */
  accentBarClassName?: string
  /** Height of the bar below, kept clear so the drawer reads as its second row. */
  bottomInset?: number
  /** Visible label and the drawer's accessible name. Defaults to `'More'`. */
  label?: string
  /** Called with the chosen item's key; the drawer has closed by then. */
  onNavigate?: (key: string) => void
}

type FocusTarget = { focus?: () => void } | null

/** Focus returns to More once the drawer has closed; the open drawer traps focus while it is up. */
function useFocusReturn(isOpen: boolean) {
  const moreRef = useRef<ViewHandle>(null)
  const wasOpen = useRef(false)
  useEffect(() => {
    if (wasOpen.current && !isOpen) (moreRef.current as FocusTarget)?.focus?.()
    wasOpen.current = isOpen
  }, [isOpen])
  return moreRef
}

interface OverflowRowsProps extends Pick<
  NavMoreProps,
  'items' | 'activeKey' | 'accentClassName' | 'accentBarClassName'
> {
  liveKey: string | null
  /** The item focus moves to once the drawer shows: the current page, else the first. */
  focusTargetRef: RefObject<ViewHandle>
  onChoose: (key: string) => void
}

/** The overflow as rows of bar cells, split evenly, the last row lined up under the first. */
function OverflowRows({
  items,
  activeKey,
  liveKey,
  focusTargetRef,
  onChoose,
  ...accent
}: OverflowRowsProps) {
  const { width } = useWindowDimensions()
  const { rows, columns } = overflowRows(items, width)
  const focusKey = items.some((item) => item.key === activeKey) ? activeKey : items[0]?.key
  return (
    <ScrollView className="py-inset-xs" testID="nav-more-rows">
      {rows.map((row) => (
        <View key={row[0].key} className="flex-row">
          {row.map((item) => (
            <View key={item.key} style={{ width: `${100 / columns}%` }}>
              <NavItem
                pressableRef={item.key === focusKey ? focusTargetRef : undefined}
                icon={item.icon}
                label={item.label}
                active={item.key === activeKey}
                live={item.key === liveKey && item.key !== activeKey}
                placement="bar"
                onPress={() => onChoose(item.key)}
                {...accent}
              />
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  )
}

/**
 * Shell S2 · NavMore — the bottom bar's last cell when the nav has more categories than the bar
 * holds. It opens a full-width drawer just above the bar that reads as the bar's second row:
 * the same cells, as many rows as the items need, split evenly with columns lined up, scrolling
 * past half the window. Choosing an item, Escape, a press outside or on More closes it; focus
 * moves into the drawer when it shows and back to More when it closes.
 */
export function NavMore({
  items,
  activeKey,
  liveKey = null,
  bottomInset = 0,
  label = 'More',
  onNavigate,
  ...accent
}: NavMoreProps) {
  const [isOpen, setIsOpen] = useState(false)
  const moreRef = useFocusReturn(isOpen)
  const focusTargetRef = useRef<ViewHandle>(null)
  const { height } = useWindowDimensions()
  const holdsActive = items.some((item) => item.key === activeKey)
  const holdsLive = items.some((item) => item.key === liveKey && item.key !== activeKey)

  return (
    <>
      <NavItem
        pressableRef={moreRef}
        icon={<EllipsisIcon size={20} color="currentColor" />}
        label={label}
        active={holdsActive}
        live={holdsLive}
        isExpanded={isOpen}
        placement="bar"
        onPress={() => setIsOpen(!isOpen)}
        {...accent}
      />
      <Drawer
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onShow={() => (focusTargetRef.current as FocusTarget)?.focus?.()}
        placement="bottom"
        showCloseButton={false}
        accessibilityLabel={label}
        bottomInset={bottomInset}
        className="h-auto rounded-t-xl"
        style={{ maxHeight: Math.round(height * MAX_DRAWER_SHARE) }}
      >
        <OverflowRows
          items={items}
          activeKey={activeKey}
          liveKey={liveKey}
          focusTargetRef={focusTargetRef}
          onChoose={(key) => {
            setIsOpen(false)
            onNavigate?.(key)
          }}
          {...accent}
        />
      </Drawer>
    </>
  )
}
