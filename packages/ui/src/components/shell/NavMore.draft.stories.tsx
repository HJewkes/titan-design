import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { cn } from '../../utils/cn'
import {
  ActivityIcon,
  AwardIcon,
  BotIcon,
  BrainIcon,
  DumbbellIcon,
  HistoryIcon,
  LayersIcon,
  PersonStandingIcon,
  ScaleIcon,
  StarIcon,
  SvgIcon,
  TargetIcon,
  TrendingUpIcon,
  type IconProps,
} from '../icons'
import { Surface } from '../ui/surface'
import { Typography } from '../ui/typography'
import { NavItem } from './NavItem'
import { type SideNavItem } from './SideNav'
import { TopBar } from './TopBar'
import { barCapacity, splitNavOverflow } from './navOverflow'
import { PinnedLiveStrip } from './workout/PinnedLiveStrip'
import { LIVE_STRIP_SCENARIOS } from './workout/pinnedLiveStrip-fixture'

/** A: the first-round sheet. A1: bar rows. A2: two columns of rows. A3: wrapping chips. */
type Variant = 'A' | 'A1' | 'A2' | 'A3'

const VARIANT_NAMES: Record<Variant, string> = {
  A: 'A · present grid',
  A1: 'A1 · bar rows',
  A2: 'A2 · two columns',
  A3: 'A3 · chips',
}

function MoreIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="5" cy="12" r="1.4" />
      <circle cx="12" cy="12" r="1.4" />
      <circle cx="19" cy="12" r="1.4" />
    </SvgIcon>
  )
}

const glyph = (Icon: (p: IconProps) => ReactNode) => <Icon size={20} color="currentColor" />

const ALL: SideNavItem[] = [
  { key: 'live', label: 'Live', icon: glyph(ActivityIcon) },
  { key: 'review', label: 'Review', icon: glyph(HistoryIcon) },
  { key: 'plan', label: 'Plan', icon: glyph(LayersIcon) },
  { key: 'goals', label: 'Goals', icon: glyph(TargetIcon) },
  { key: 'checkin', label: 'Check-in', icon: glyph(ScaleIcon) },
  { key: 'body', label: 'Body', icon: glyph(PersonStandingIcon) },
  { key: 'weight', label: 'Weight', icon: glyph(DumbbellIcon) },
  { key: 'trends', label: 'Trends', icon: glyph(TrendingUpIcon) },
  { key: 'records', label: 'Records', icon: glyph(AwardIcon) },
  { key: 'coach', label: 'Coach', icon: glyph(BotIcon) },
  { key: 'insights', label: 'Insights', icon: glyph(BrainIcon) },
  { key: 'favourites', label: 'Favourites', icon: glyph(StarIcon) },
]

/** Synthetic stress label: the longest a category name is likely to get. */
const LONGEST: SideNavItem = { key: 'measurements', label: 'Measurements', icon: glyph(StarIcon) }

interface FrameSpec {
  variant: Variant
  width: number
  items: SideNavItem[]
  activeKey: string
  open: boolean
  safeArea?: boolean
  caption: string
}

function split(spec: FrameSpec) {
  return splitNavOverflow(spec.items, spec.width)
}

function MoreCell({ spec, inMore }: { spec: FrameSpec; inMore: SideNavItem[] }) {
  const current = inMore.some((i) => i.key === spec.activeKey)
  return (
    <View className={cn('flex-1', spec.open && 'bg-interactive-selected')}>
      <NavItem icon={glyph(MoreIcon)} label="More" active={current} placement="bar" />
    </View>
  )
}

function Bar({ spec }: { spec: FrameSpec }) {
  const { inBar, inMore } = split(spec)
  return (
    <View
      className={cn(
        'relative w-full flex-row border-t border-hairline bg-background-base',
        spec.safeArea && 'pb-[34px]'
      )}
    >
      {inBar.map((item) => (
        <NavItem
          key={item.key}
          icon={item.icon}
          label={item.label}
          active={item.key === spec.activeKey}
          placement="bar"
        />
      ))}
      {inMore.length > 0 ? <MoreCell spec={spec} inMore={inMore} /> : null}
      {spec.safeArea ? (
        <View className="absolute bottom-2 left-0 right-0 mx-auto h-[5px] w-[134px] rounded-full bg-hairline-strong" />
      ) : null}
    </View>
  )
}

interface DrawerProps {
  items: SideNavItem[]
  activeKey: string
  width: number
}

function GridTile({ item, active }: { item: SideNavItem; active: boolean }) {
  return (
    <View
      className={cn(
        'h-[72px] w-1/3 items-center justify-center gap-1 rounded-lg',
        active ? 'bg-interactive-selected text-brand-primary' : 'text-text-secondary'
      )}
    >
      {item.icon}
      <Typography variant="caption" className={active ? 'text-text-primary' : 'text-text-secondary'}>
        {item.label}
      </Typography>
    </View>
  )
}

/** The first-round A, unchanged: a handle and a three-column grid of 72px tiles. */
function PresentGrid({ items, activeKey }: DrawerProps) {
  return (
    <>
      <View className="items-center py-inset-sm">
        <View className="h-1 w-9 rounded-full bg-hairline-strong" />
      </View>
      <View className="flex-row flex-wrap px-inset-md pb-inset-md">
        {items.map((item) => (
          <GridTile key={item.key} item={item} active={item.key === activeKey} />
        ))}
      </View>
    </>
  )
}

/** Rows balanced so no row is a lone orphan: 7 at six-a-row is 4 + 3, not 6 + 1. */
function balancedRows<T>(items: T[], perRowMax: number): T[][] {
  const rows = Math.ceil(items.length / perRowMax)
  const perRow = Math.ceil(items.length / rows)
  return Array.from({ length: rows }, (_, r) => items.slice(r * perRow, (r + 1) * perRow))
}

/** A1: the overflow as a second bar, cells in the bar's own 46px icon-over-label rhythm. */
function BarRows({ items, activeKey, width }: DrawerProps) {
  const rows = balancedRows(items, barCapacity(width))
  const perRow = rows[0]?.length ?? 1
  return (
    <View className="py-inset-xs">
      {rows.map((row, r) => (
        <View key={r} className="flex-row">
          {row.map((item) => (
            <View key={item.key} style={{ width: `${100 / perRow}%` }}>
              <NavItem
                icon={item.icon}
                label={item.label}
                active={item.key === activeKey}
                placement="bar"
              />
            </View>
          ))}
        </View>
      ))}
    </View>
  )
}

/** A2: two columns of 44px rows, icon left of label. */
function TwoColumns({ items, activeKey }: DrawerProps) {
  return (
    <View className="flex-row flex-wrap p-inset-xs">
      {items.map((item) => {
        const active = item.key === activeKey
        return (
          <View
            key={item.key}
            className={cn(
              'h-11 w-1/2 flex-row items-center gap-3 rounded-md px-inset-md',
              active ? 'bg-interactive-selected text-brand-primary' : 'text-text-secondary'
            )}
          >
            {item.icon}
            <Typography
              variant="body2"
              numberOfLines={1}
              className={cn('flex-1', active ? 'text-text-primary' : 'text-text-secondary')}
            >
              {item.label}
            </Typography>
          </View>
        )
      })}
    </View>
  )
}

/** A3: content-width 44px chips that wrap, so a short list is one line and nothing is orphaned. */
function Chips({ items, activeKey }: DrawerProps) {
  return (
    <View className="flex-row flex-wrap gap-2 p-inset-sm">
      {items.map((item) => {
        const active = item.key === activeKey
        return (
          <View
            key={item.key}
            className={cn(
              'h-11 flex-row items-center gap-2 rounded-full border px-inset-md',
              active
                ? 'border-brand-primary bg-interactive-selected text-brand-primary'
                : 'border-hairline text-text-secondary'
            )}
          >
            {item.icon}
            <Typography variant="body2" className={active ? 'text-text-primary' : 'text-text-secondary'}>
              {item.label}
            </Typography>
          </View>
        )
      })}
    </View>
  )
}

const DRAWERS: Record<Variant, (p: DrawerProps) => ReactNode> = {
  A: PresentGrid,
  A1: BarRows,
  A2: TwoColumns,
  A3: Chips,
}

function Overflow({ spec }: { spec: FrameSpec }) {
  const { inMore } = split(spec)
  if (!spec.open || inMore.length === 0) return null
  const Drawer = DRAWERS[spec.variant]
  const radius = spec.variant === 'A' ? 'rounded-t-2xl' : 'rounded-t-xl'
  return (
    <View className="absolute inset-0 justify-end">
      <View className="absolute inset-0 bg-scrim" />
      <Surface
        elevation={4}
        rounded={false}
        className={radius}
        testID={`drawer-${spec.variant}-${inMore.length}-${spec.width}`}
      >
        <Drawer items={inMore} activeKey={spec.activeKey} width={spec.width} />
      </Surface>
    </View>
  )
}

const ROWS = ['Cable Chest Press', 'Seated Row', 'Split Squat', 'Lat Pulldown', 'Face Pull']

function PageBody({ title }: { title: string }) {
  return (
    <View className="flex-1 gap-inset-md overflow-hidden px-gutter-sm pt-gutter-sm">
      <PinnedLiveStrip {...LIVE_STRIP_SCENARIOS.set} onPress={() => undefined} />
      <Typography variant="h4" color="primary">
        {title}
      </Typography>
      {ROWS.map((name, i) => (
        <View key={name} className="gap-0.5 border-b border-hairline pb-inset-md">
          <Typography variant="subtitle2" color="primary">{`Day ${9 - i} · ${name}`}</Typography>
          <Typography variant="body2" color="tertiary">{`3 sets · ${8 + i} reps`}</Typography>
        </View>
      ))}
    </View>
  )
}

const FRAME_HEIGHT = 560

function PhoneFrame({ spec }: { spec: FrameSpec }) {
  const title = spec.items.find((i) => i.key === spec.activeKey)?.label ?? ''
  return (
    <View className="gap-1">
      <Typography variant="caption" color="secondary" style={{ width: spec.width }}>
        {spec.caption}
      </Typography>
      <Surface
        level="base"
        className="overflow-hidden border border-hairline"
        style={{ width: spec.width, height: FRAME_HEIGHT + (spec.safeArea ? 34 : 0) }}
      >
        <TopBar brand="voltras" />
        <View className="relative flex-1">
          <PageBody title={title} />
          <Overflow spec={spec} />
        </View>
        <Bar spec={spec} />
      </Surface>
    </View>
  )
}

function Board({ title, frames }: { title: string; frames: FrameSpec[][] }) {
  return (
    <View testID="board" className="gap-section-sm self-start bg-background-base p-gutter-sm">
      <Typography variant="h4" color="primary">
        {title}
      </Typography>
      {frames.map((row, r) => (
        <View key={r} className="flex-row items-end gap-4">
          {row.map((spec) => (
            <PhoneFrame key={spec.caption} spec={spec} />
          ))}
        </View>
      ))}
    </View>
  )
}

const VARIANTS: Variant[] = ['A', 'A1', 'A2', 'A3']

/** Nav items whose overflow at `width` holds `count`, Weight always among them. */
function itemsWithOverflow(count: number, width: number, items = ALL): SideNavItem[] {
  return items.slice(0, barCapacity(width) - 1 + count)
}

function openFrame(
  variant: Variant,
  count: number,
  width = 390,
  extra?: Partial<FrameSpec>
): FrameSpec {
  return {
    variant,
    width,
    items: itemsWithOverflow(count, width),
    activeKey: 'weight',
    open: true,
    caption: `${VARIANT_NAMES[variant]} · ${count} in More · ${width}px`,
    ...extra,
  }
}

const meta: Meta = {
  title: 'Lab/Drafts/Nav More',
  tags: ['status:lab', '!status:review', '!test'],
  parameters: { layout: 'fullscreen' },
}
export default meta

/** The present A beside the denser A1–A3 at 390, open, four in More, on Weight. */
export const DenseComparison: StoryObj = {
  render: () => (
    <Board
      title="390 px · More open · 4 items in More · on Weight"
      frames={[VARIANTS.map((v) => openFrame(v, 4))]}
    />
  ),
}

/** Each variant with 2, 3, 5 and 7 in More, where an orphan row shows. */
export const DenseCounts: StoryObj = {
  render: () => (
    <Board
      title="390 px · More open · 2, 3, 5 and 7 items in More"
      frames={VARIANTS.map((v) => [2, 3, 5, 7].map((n) => openFrame(v, n)))}
    />
  ),
}

const withLongest = [...ALL.slice(0, 8), LONGEST]

/** 320 with the longest label in More, and 390 over an iPhone home-indicator inset. */
export const DenseEdges: StoryObj = {
  render: () => (
    <Board
      title="320 px with the longest label · 390 px over the iPhone safe area"
      frames={[
        VARIANTS.map((v) =>
          openFrame(v, 5, 320, { items: withLongest, caption: `${VARIANT_NAMES[v]} · 320px` })
        ),
        VARIANTS.map((v) =>
          openFrame(v, 4, 390, { safeArea: true, caption: `${VARIANT_NAMES[v]} · safe area` })
        ),
      ]}
    />
  ),
}
