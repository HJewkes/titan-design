import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { cn } from '../../utils/cn'
import {
  ActivityIcon,
  AwardIcon,
  DumbbellIcon,
  HistoryIcon,
  LayersIcon,
  PersonStandingIcon,
  ScaleIcon,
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
import { splitNavOverflow } from './navOverflow'
import { PinnedLiveStrip } from './workout/PinnedLiveStrip'
import { LIVE_STRIP_SCENARIOS } from './workout/pinnedLiveStrip-fixture'

type Design = 'A' | 'B' | 'C'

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
]

/** Live moved to the end, so the attention case can put it behind More. */
const LIVE_LAST = [...ALL.slice(1, 7), ALL[0]]

interface FrameSpec {
  design: Design
  width: number
  items: SideNavItem[]
  activeKey: string
  liveKey?: string
  open?: boolean
  pinned?: string[]
  minItemWidth?: number
  caption: string
}

function LiveDot() {
  return <View className="absolute right-[-3px] top-[-2px] h-2 w-2 rounded-full bg-status-live" />
}

function MoreCell({
  spec,
  inMore,
}: {
  spec: FrameSpec
  inMore: SideNavItem[]
}) {
  const current = inMore.find((i) => i.key === spec.activeKey)
  const hasLive = inMore.some((i) => i.key === spec.liveKey)
  const wearsPage = spec.design === 'C' ? current : undefined
  const icon = (
    <View className="relative">
      {wearsPage ? current.icon : glyph(MoreIcon)}
      {hasLive ? <LiveDot /> : null}
    </View>
  )
  return (
    <View className={cn('flex-1', spec.open && 'bg-interactive-selected')}>
      <NavItem
        icon={icon}
        label={wearsPage ? `${current.label} ▴` : 'More'}
        active={Boolean(current)}
        live={hasLive ? !current : false}
        placement="bar"
      />
    </View>
  )
}

function Bar({ spec }: { spec: FrameSpec }) {
  const pinned = new Set(spec.pinned ?? [])
  const { inBar, inMore } = splitNavOverflow(
    spec.items,
    spec.width,
    (i) => pinned.has(i.key),
    spec.minItemWidth
  )
  return (
    <View className="w-full flex-row border-t border-hairline bg-background-base">
      {inBar.map((item) => (
        <NavItem
          key={item.key}
          icon={item.icon}
          label={item.label}
          active={item.key === spec.activeKey}
          live={item.key === spec.liveKey && item.key !== spec.activeKey}
          placement="bar"
        />
      ))}
      {inMore.length > 0 ? <MoreCell spec={spec} inMore={inMore} /> : null}
    </View>
  )
}

function overflowOf(spec: FrameSpec) {
  const pinned = new Set(spec.pinned ?? [])
  return splitNavOverflow(spec.items, spec.width, (i) => pinned.has(i.key), spec.minItemWidth)
    .inMore
}

function SheetTile({ item, spec }: { item: SideNavItem; spec: FrameSpec }) {
  const active = item.key === spec.activeKey
  const live = item.key === spec.liveKey && !active
  return (
    <View
      className={cn(
        'h-[72px] w-1/3 items-center justify-center gap-1 rounded-lg',
        active ? 'bg-interactive-selected text-brand-primary' : 'text-text-secondary'
      )}
    >
      <View className="relative">
        {item.icon}
        {live ? <LiveDot /> : null}
      </View>
      <Typography
        variant="caption"
        className={cn(
          active ? 'text-text-primary' : live ? 'text-status-live-muted' : 'text-text-secondary'
        )}
      >
        {item.label}
      </Typography>
    </View>
  )
}

function Sheet({ spec }: { spec: FrameSpec }) {
  return (
    <Surface elevation={4} rounded={false} className="rounded-t-2xl px-inset-md pb-inset-md">
      <View className="items-center py-inset-sm">
        <View className="h-1 w-9 rounded-full bg-hairline-strong" />
      </View>
      <View className="flex-row flex-wrap">
        {overflowOf(spec).map((item) => (
          <SheetTile key={item.key} item={item} spec={spec} />
        ))}
      </View>
    </Surface>
  )
}

function MenuRow({ item, spec }: { item: SideNavItem; spec: FrameSpec }) {
  const active = item.key === spec.activeKey
  const live = item.key === spec.liveKey && !active
  return (
    <View
      className={cn(
        'relative h-11 flex-row items-center gap-3 px-inset-lg',
        active && 'bg-interactive-selected'
      )}
    >
      {active ? (
        <View className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r bg-brand-primary" />
      ) : null}
      <View className={active ? 'text-brand-primary' : 'text-text-secondary'}>{item.icon}</View>
      <Typography
        variant="body2"
        className={cn('flex-1', live ? 'text-status-live-muted' : 'text-text-primary')}
      >
        {item.label}
      </Typography>
      {live ? <View className="h-2 w-2 rounded-full bg-status-live" /> : null}
    </View>
  )
}

function MenuPanel({ spec }: { spec: FrameSpec }) {
  return (
    <Surface
      elevation={4}
      rounded={false}
      className="absolute bottom-1 right-1 min-w-[180px] rounded-lg py-inset-xs"
    >
      {overflowOf(spec).map((item) => (
        <MenuRow key={item.key} item={item} spec={spec} />
      ))}
    </Surface>
  )
}

function Overflow({ spec }: { spec: FrameSpec }) {
  if (!spec.open || overflowOf(spec).length === 0) return null
  return (
    <View className="absolute inset-0 justify-end">
      {spec.design === 'B' ? (
        <View className="absolute inset-0 bg-scrim-subtle" />
      ) : (
        <View className="absolute inset-0 bg-scrim" />
      )}
      {spec.design === 'B' ? <MenuPanel spec={spec} /> : <Sheet spec={spec} />}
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
        style={{ width: spec.width, height: 600 }}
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
    <View className="gap-section-sm bg-background-base p-gutter-md">
      <Typography variant="h4" color="primary">
        {title}
      </Typography>
      {frames.map((row, r) => (
        <View key={r} className="flex-row items-end gap-6">
          {row.map((spec) => (
            <PhoneFrame key={spec.caption} spec={spec} />
          ))}
        </View>
      ))}
    </View>
  )
}

const n = (count: number) => ALL.slice(0, count)

function designFrames(design: Design): FrameSpec[][] {
  const f = (s: Omit<FrameSpec, 'design'>): FrameSpec => ({ design, ...s })
  return [
    [
      f({ width: 360, items: n(6), activeKey: 'review', caption: '360 · 6 items · all fit, no More' }),
      f({ width: 360, items: n(7), activeKey: 'review', caption: '360 · 7 items · closed' }),
      f({ width: 360, items: n(9), activeKey: 'review', caption: '360 · 9 items · closed' }),
      f({ width: 320, items: n(7), activeKey: 'review', caption: '320 · 7 items · 4 + More' }),
      f({ width: 320, items: n(7), activeKey: 'review', open: true, caption: '320 · 7 · open' }),
    ],
    [
      f({ width: 390, items: n(6), activeKey: 'review', caption: '390 · 6 items · all fit' }),
      f({ width: 390, items: n(7), activeKey: 'review', open: true, caption: '390 · 7 · open' }),
      f({ width: 390, items: n(9), activeKey: 'review', open: true, caption: '390 · 9 · open' }),
      f({ width: 390, items: n(9), activeKey: 'weight', caption: '390 · 9 · on Weight (in More)' }),
      f({
        width: 390,
        items: n(9),
        activeKey: 'weight',
        open: true,
        caption: '390 · 9 · on Weight, open',
      }),
    ],
    [
      f({
        width: 360,
        items: LIVE_LAST,
        activeKey: 'review',
        liveKey: 'live',
        caption: '360 · Live last, set running, in More',
      }),
      f({
        width: 360,
        items: LIVE_LAST,
        activeKey: 'review',
        liveKey: 'live',
        open: true,
        caption: '360 · same, open',
      }),
      f({
        width: 360,
        items: LIVE_LAST,
        activeKey: 'review',
        liveKey: 'live',
        pinned: ['live'],
        caption: '360 · Live pinned: stays in bar',
      }),
    ],
  ]
}

const meta: Meta = {
  title: 'Lab/Drafts/Nav More',
  tags: ['status:lab', '!status:review', '!test'],
  parameters: { layout: 'fullscreen' },
}
export default meta

/** A: More opens a sheet of large tiles from the bottom, above the bar. */
export const DesignA: StoryObj = {
  render: () => <Board title="A · bottom sheet grid" frames={designFrames('A')} />,
}

/** B: More opens a small menu anchored to the button. */
export const DesignB: StoryObj = {
  render: () => <Board title="B · anchored menu" frames={designFrames('B')} />,
}

/** C: A's sheet, but when the current page lives in More, the More cell wears that page. */
export const DesignC: StoryObj = {
  render: () => <Board title="C · More wears the current page" frames={designFrames('C')} />,
}

const compare = (design: Design, label: string, open: boolean): FrameSpec => ({
  design,
  width: 390,
  items: n(9),
  activeKey: 'weight',
  liveKey: 'live',
  open,
  caption: `${label} · ${open ? 'open' : 'closed'}`,
})

/** A, B and C side by side at 390, nine items, on Weight (inside More). */
export const Comparison390: StoryObj = {
  render: () => (
    <Board
      title="390 px · 9 items · current page (Weight) inside More"
      frames={[
        [compare('A', 'A sheet', false), compare('B', 'B menu', false), compare('C', 'C wears page', false)],
        [compare('A', 'A sheet', true), compare('B', 'B menu', true), compare('C', 'C wears page', true)],
      ]}
    />
  ),
}

/** Six squeezed at 60 px against four plus More at a 72 px minimum, at 360. */
export const SixVsFivePlusMore: StoryObj = {
  render: () => (
    <Board
      title="360 px · six items: six cells of 60 vs five cells of 72 (4 + More)"
      frames={[
        [
          { design: 'A', width: 360, items: n(6), activeKey: 'review', caption: 'six squeezed (60 px)' },
          {
            design: 'A',
            width: 360,
            items: n(6),
            activeKey: 'review',
            minItemWidth: 72,
            caption: '4 + More (72 px min)',
          },
          {
            design: 'A',
            width: 360,
            items: n(6),
            activeKey: 'review',
            minItemWidth: 72,
            open: true,
            caption: '4 + More, open',
          },
        ],
      ]}
    />
  ),
}
