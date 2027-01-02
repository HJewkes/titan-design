import type { Meta, StoryObj } from '@storybook/react-vite'
import { View } from 'react-native'
import { DayStrip, type DayStripDay } from './DayStrip'

const open = () => {}

const week: DayStripDay[] = [
  { id: '1', day: 'Mon', name: 'Upper', status: 'done', label: 'Monday, Upper A, done' },
  { id: '2', day: 'Tue', name: 'Lower', status: 'missed', label: 'Tuesday, Lower A, missed' },
  { id: '3', day: 'Wed', name: 'Rest', note: 'moved', label: 'Wednesday, Upper B moved away' },
  { id: '4', day: 'Today', isToday: true, name: 'Upper', status: 'today', label: 'Today, Upper B' },
  { id: '5', day: 'Fri', name: 'Lower', status: 'planned', label: 'Friday, Lower B, planned' },
  { id: '6', day: 'Sat', name: 'Arms', status: 'skipped', label: 'Saturday, Arms, skipped' },
  { id: '7', day: 'Sun', name: 'Rest', label: 'Sunday, Rest' },
].map((day) => ('status' in day ? { ...day, onPress: open } : day)) as DayStripDay[]

const meta: Meta<typeof DayStrip> = {
  title: 'Custom/Workout/DayStrip',
  component: DayStrip,
  tags: ['autodocs', 'status:candidate', '!status:review'],
  args: {
    days: week.map((day) => (day.id === '5' ? { ...day, isSelected: true } : day)),
  },
  argTypes: { days: { control: 'object' } },
  decorators: [
    (Story) => (
      <View style={{ width: 358 }}>
        <Story />
      </View>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          '**Molecule.** The days of one week, with room for a day that has no workout; ' +
          '[WeekRow](?path=/docs/custom-workout-weekrow--docs) lists workouts and has none. The ' +
          'caller gives the day names, the workout names and what a screen reader says. To pick a ' +
          'day for a move, mark the days that can take it with `isFree` and give only those an ' +
          '`onPress`.',
      },
    },
  },
}
export default meta
type Story = StoryObj<typeof DayStrip>

export const Default: Story = {}
