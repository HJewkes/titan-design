import type { Meta, StoryObj } from '@storybook/react-vite'
import { ScrollView, View } from 'react-native'
import { WorkoutShell } from './WorkoutShell'
import { workoutNavItems } from './workoutNavItems'
import { PinnedLiveStrip } from './PinnedLiveStrip'
import { LIVE_STRIP_SCENARIOS } from './pinnedLiveStrip-fixture'
import { type SideNavItem } from '../SideNav'
import { ScaleIcon, TargetIcon } from '../../icons'
import { Surface } from '../../ui/surface'
import { Typography } from '../../ui/typography'

/**
 * `Pages/WorkoutShell` — the workout wall-dashboard chrome as one registered surface.
 * Composes the generic AppShell and fills its slots with the workout's own chrome, so
 * the dashboard app mounts a single component.
 */
const meta: Meta<typeof WorkoutShell> = {
  title: 'Pages/WorkoutShell',
  component: WorkoutShell,
  tags: ['autodocs', 'status:candidate', '!status:review'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '**Page shell (workout app).** Composes ' +
          '[AppShell](?path=/docs/pages-appshell--docs) and fills its top-bar slot with ' +
          '[WorkoutTopBar](?path=/docs/shell-workout-workouttopbar--docs) — which pulls in ' +
          'DeviceMenu, DeviceRow, DeviceIndicator and SessionStatePill — and its nav slot with ' +
          'the four workout categories. Mount this instead of re-assembling the chrome per ' +
          'view.\n\nThis is the AW-132 shape: the generic shell knows nothing about devices or ' +
          'session state; this component is the whole workout-specific surface.',
      },
    },
  },
  argTypes: {
    state: { control: 'select', options: ['live', 'rest', 'idle'] },
    activeKey: { control: 'select', options: ['live', 'review', 'program', 'body'] },
    liveKey: { control: 'select', options: [null, 'live', 'review', 'program', 'body'] },
    onNavigate: { control: false },
    onSelectDevice: { control: false },
  },
  decorators: [
    (Story) => (
      <Surface level="base" style={{ height: '100vh' as unknown as number }}>
        <Story />
      </Surface>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof WorkoutShell>

export const Default: Story = {
  args: { activeKey: 'live', state: 'live' },
}

// Six categories, as the dashboard app carries them: the workout four plus Goals and Check-in.
const sixNavItems: SideNavItem[] = [
  ...workoutNavItems.slice(0, 3),
  { key: 'goals', label: 'Goals', icon: <TargetIcon size={20} color="currentColor" /> },
  { key: 'checkin', label: 'Check-in', icon: <ScaleIcon size={20} color="currentColor" /> },
  workoutNavItems[3],
]

const EXERCISES = ['Cable Chest Press', 'Seated Row', 'Split Squat', 'Lat Pulldown', 'Face Pull']

// Synthetic history, long enough to scroll on a phone.
const sessions = Array.from({ length: 14 }, (_, i) => ({
  id: `s${i}`,
  day: `Day ${14 - i}`,
  exercise: EXERCISES[i % EXERCISES.length],
  summary: `${3 + (i % 2)} sets · ${8 + (i % 4)} reps · ${40 + i * 2.5} kg`,
}))

function ReviewPage() {
  return (
    <View className="flex-1">
      <View className="px-gutter-sm pt-gutter-sm">
        <PinnedLiveStrip {...LIVE_STRIP_SCENARIOS.set} onPress={() => undefined} />
      </View>
      <ScrollView testID="review-scroll" className="flex-1">
        <View className="gap-inset-md p-gutter-sm">
          <Typography variant="h4" color="primary">
            Review
          </Typography>
          {sessions.map((row) => (
            <View key={row.id} className="gap-0.5 border-b border-hairline pb-inset-md">
              <Typography variant="subtitle2" color="primary">
                {row.day} · {row.exercise}
              </Typography>
              <Typography variant="body2" color="tertiary">
                {row.summary}
              </Typography>
            </View>
          ))}
          <Typography testID="review-end" variant="caption" color="tertiary">
            End of history
          </Typography>
        </View>
      </ScrollView>
    </View>
  )
}

/** A page mounted in the content slot: six categories, the pinned live strip and a scrolling list. */
export const WithContent: Story = {
  args: { activeKey: 'review', state: 'live', liveKey: 'live', navItems: sixNavItems },
  render: (args) => (
    <WorkoutShell {...args} contentPadding="none">
      <ReviewPage />
    </WorkoutShell>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The shell with a page mounted in its content slot, a set running off-view. Narrow the ' +
          'canvas below 600px to see the nav move to a bottom bar.',
      },
    },
  },
}
