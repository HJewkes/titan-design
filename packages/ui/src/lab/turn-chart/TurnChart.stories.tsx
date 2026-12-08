import type { Meta, StoryObj } from '@storybook/react-vite'
import { View } from 'react-native'

import type { ThemeMode } from '../../theme/tokens/semantic'
import { ThemeFrame } from './ThemeFrame'
import { FIXTURES, type FixtureKey } from './turn-chart-fixtures'
import { TurnChartCard } from './TurnChartCard'
import { TurnChartGallery } from './TurnChartGallery'
import type { ZoneTone } from './turnChartPalette'

interface Args {
  fixture: FixtureKey
  theme: ThemeMode
  cardWidth: number
  tone: ZoneTone
  /** Hold the turn: -1 leaves it to the tabs, keys and drag. */
  progress: number
  speed: number
  animate: boolean
}

function Live({ fixture, theme, cardWidth, tone, progress, speed, animate }: Args) {
  return (
    <ThemeFrame mode={theme} className="items-start p-gutter-md">
      <View style={{ width: cardWidth }}>
        <TurnChartCard
          fixture={FIXTURES[fixture]}
          title="Estimate"
          tone={tone}
          progress={progress < 0 ? undefined : progress}
          speed={speed}
          animate={animate}
        />
      </View>
    </ThemeFrame>
  )
}

const meta: Meta<Args> = {
  title: 'Lab/TurnChart/TurnChart',
  tags: ['autodocs', 'status:lab', '!status:review'],
  args: {
    fixture: 'zones',
    theme: 'dark',
    cardWidth: 360,
    tone: 'titan',
    progress: -1,
    speed: 1,
    animate: true,
  },
  argTypes: {
    fixture: { control: 'select', options: Object.keys(FIXTURES) },
    theme: { control: 'inline-radio', options: ['dark', 'light'] },
    cardWidth: { control: { type: 'range', min: 280, max: 960, step: 20 } },
    tone: { control: 'inline-radio', options: ['titan', 'faithful'] },
    progress: { control: { type: 'range', min: -1, max: 1, step: 0.01 } },
    speed: { control: { type: 'range', min: 0.1, max: 1, step: 0.05 } },
    animate: {
      control: 'boolean',
      description: 'Off: every change cuts, as under reduced motion.',
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          '**Lab exploration** (TD-1203), not exported. A line with nested interval bands that zooms between ' +
          'periods and turns in 3D into a single-reading bar; geometry from the owner’s chart-turn prototype, ' +
          'colour and type from titan tokens, rendered through react-native-svg. Composes ' +
          '[Card](?path=/docs/components-molecules-card--docs), [Tabs](?path=/docs/components-molecules-tabs--docs) ' +
          'and [Typography](?path=/docs/foundations-typography--docs). Use the tabs, arrow keys, or drag the chart ' +
          'sideways. See `ROUND-0.md` beside the source.',
      },
    },
  },
  render: (args) => <Live {...args} />,
}

export default meta
type Story = StoryObj<Args>

export const Default: Story = {}

/** Every state, dark beside light, as pinned frames. */
export const Overview: Story = {
  parameters: { controls: { disable: true }, layout: 'fullscreen' },
  render: () => (
    <View className="p-gutter-md">
      <TurnChartGallery />
    </View>
  ),
}
