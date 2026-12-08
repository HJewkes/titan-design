import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import {
  AwardIcon,
  BotIcon,
  BrainIcon,
  DumbbellIcon,
  ScaleIcon,
  StarIcon,
  TargetIcon,
  TrendingUpIcon,
  type IconProps,
} from '../icons'
import { Typography } from '../ui/typography'
import { type SideNavItem } from './SideNav'
import { NavMore } from './NavMore'
import { WorkoutShell } from './workout/WorkoutShell'
import { PinnedLiveStrip } from './workout/PinnedLiveStrip'
import { LIVE_STRIP_SCENARIOS } from './workout/pinnedLiveStrip-fixture'
import { workoutNavItems } from './workout/workoutNavItems'

const glyph = (Icon: (p: IconProps) => ReactNode) => <Icon size={20} color="currentColor" />

// Synthetic categories past the workout four: enough to put seven behind More at 390px.
const NAV_ITEMS: SideNavItem[] = [
  ...workoutNavItems.slice(0, 3),
  { key: 'goals', label: 'Goals', icon: glyph(TargetIcon) },
  { key: 'checkin', label: 'Check-in', icon: glyph(ScaleIcon) },
  workoutNavItems[3],
  { key: 'weight', label: 'Weight', icon: glyph(DumbbellIcon) },
  { key: 'trends', label: 'Trends', icon: glyph(TrendingUpIcon) },
  { key: 'records', label: 'Records', icon: glyph(AwardIcon) },
  { key: 'coach', label: 'Coach', icon: glyph(BotIcon) },
  { key: 'insights', label: 'Insights', icon: glyph(BrainIcon) },
  { key: 'favourites', label: 'Favourites', icon: glyph(StarIcon) },
]

/** A 390px bar keeps five items, so `inMore` items overflow behind More. */
const BAR_ITEMS_AT_390 = 5

interface StoryArgs {
  inMore: number
  activeKey: string
}

function PhonePage({ title }: { title: string }) {
  return (
    <View className="flex-1 gap-inset-md p-gutter-sm">
      <PinnedLiveStrip {...LIVE_STRIP_SCENARIOS.set} onPress={() => undefined} />
      <Typography variant="h4" color="primary">
        {title}
      </Typography>
      <Typography variant="body2" color="tertiary">
        Synthetic page body. Below 600px the nav is a bottom bar; More holds what does not fit.
      </Typography>
    </View>
  )
}

const meta: Meta<StoryArgs> = {
  title: 'Shell/NavMore',
  component: NavMore as unknown as Meta<StoryArgs>['component'],
  tags: ['autodocs', 'status:candidate', '!status:review'],
  args: { inMore: 4, activeKey: 'weight' },
  argTypes: {
    inMore: { control: 'select', options: [2, 3, 4, 5, 6, 7] },
    activeKey: { control: 'select', options: NAV_ITEMS.map((item) => item.key) },
  },
  render: function Render({ inMore, activeKey }) {
    const items = NAV_ITEMS.slice(0, BAR_ITEMS_AT_390 + inMore)
    const title = items.find((item) => item.key === activeKey)?.label ?? ''
    return (
      <View className="h-screen">
        <WorkoutShell navItems={items} activeKey={activeKey} contentPadding="none">
          <PhonePage title={title} />
        </WorkoutShell>
      </View>
    )
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '**Organism** (shell region). The phone bottom bar’s More: when the nav holds more ' +
          'categories than fit at 60px each, the bar keeps that many less one and More opens a ' +
          'full-width [Drawer](?path=/docs/components-organisms-drawer--docs) of the rest as ' +
          'further rows of [NavItem](?path=/docs/shell-navitem--docs) cells. `inMore` sets how many ' +
          'overflow at 390px; narrow the canvas below 600px to see the bar.',
      },
    },
  },
}
export default meta

export const Default: StoryObj<StoryArgs> = {}
