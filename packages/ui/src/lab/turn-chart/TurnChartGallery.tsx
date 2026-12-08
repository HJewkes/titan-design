// Every state the owner asked to see, dark beside light, as pinned frames: the review surface for
// the lab turn chart. Each frame carries a `testID` the still capture reads.
import { View } from 'react-native'

import { Typography } from '../../components/ui/typography'
import type { ThemeMode } from '../../theme/tokens/semantic'
import { READING_VIEW, type TurnView } from './geometry/types'
import { ThemeFrame } from './ThemeFrame'
import { FIXTURES, type FixtureKey } from './turn-chart-fixtures'
import { TurnChartCard } from './TurnChartCard'
import type { ZoneTone } from './turnChartPalette'

export const PHONE_CARD = 360
export const WIDE_CARD = 720

export interface GalleryFrame {
  key: string
  caption: string
  fixture: FixtureKey
  view?: TurnView
  progress?: number
  tone?: ZoneTone
  card?: number
}

const MID = 0.69

export const GALLERY: { title: string; frames: GalleryFrame[] }[] = [
  {
    title: 'One series, nested bands',
    frames: [
      { key: 'zones-flat', caption: 'History, 30 days', fixture: 'zones', view: '30d' },
      {
        key: 'zones-mid',
        caption: 'Mid-turn (69%)',
        fixture: 'zones',
        view: READING_VIEW,
        progress: MID,
      },
      { key: 'zones-single', caption: 'Single reading', fixture: 'zones', view: READING_VIEW },
    ],
  },
  {
    title: 'Two series, two bars',
    frames: [
      { key: 'two-flat', caption: 'History, 30 days', fixture: 'two', view: '30d' },
      {
        key: 'two-mid',
        caption: 'Mid-turn (69%)',
        fixture: 'two',
        view: READING_VIEW,
        progress: MID,
      },
      { key: 'two-single', caption: 'Single reading', fixture: 'two', view: READING_VIEW },
    ],
  },
  {
    title: 'Long periods: 2,000 daily readings',
    frames: [
      { key: 'long-all', caption: 'All: trend and band, no dots', fixture: 'long', view: 'all' },
      { key: 'long-1y', caption: '1 year', fixture: 'long', view: '1y' },
      {
        key: 'long-3m',
        caption: '3 months: readings 3.6 px apart, dots just starting',
        fixture: 'long',
        view: '3m',
      },
    ],
  },
  {
    title: 'Wide',
    frames: [
      { key: 'zones-wide', caption: 'One series', fixture: 'zones', view: '30d', card: WIDE_CARD },
      { key: 'two-wide', caption: 'Two series', fixture: 'two', view: '10d', card: WIDE_CARD },
      {
        key: 'long-3m-wide',
        caption: '3 months, 2,000 readings: the dots are back',
        fixture: 'long',
        view: '3m',
        card: WIDE_CARD,
      },
    ],
  },
  {
    title: 'Titan washes beside the prototype’s graded tones',
    frames: [
      { key: 'tone-titan', caption: 'Titan: symmetric washes', fixture: 'zones', view: '30d' },
      {
        key: 'tone-faithful',
        caption: 'Faithful: graded tones',
        fixture: 'zones',
        view: '30d',
        tone: 'faithful',
      },
      {
        key: 'tone-faithful-mid',
        caption: 'Faithful, mid-turn',
        fixture: 'zones',
        view: READING_VIEW,
        progress: MID,
        tone: 'faithful',
      },
    ],
  },
  {
    title: 'Edge cases',
    frames: [
      { key: 'one-reading', caption: 'One reading', fixture: 'single', view: '30d' },
      {
        key: 'one-reading-single',
        caption: 'One reading, single view',
        fixture: 'single',
        view: READING_VIEW,
      },
      { key: 'empty', caption: 'No readings', fixture: 'empty', view: '30d' },
    ],
  },
]

function Frame({ frame, mode }: { frame: GalleryFrame; mode: ThemeMode }) {
  const fixture = FIXTURES[frame.fixture]
  const progress = frame.progress ?? (frame.view === READING_VIEW ? 1 : 0)
  return (
    <View
      testID={`frame-${frame.key}-${mode}`}
      style={{ width: frame.card ?? PHONE_CARD }}
      className="gap-stack-xs"
    >
      <Typography variant="caption" color="secondary">
        {frame.caption}
      </Typography>
      <TurnChartCard
        fixture={fixture}
        title="Estimate"
        view={frame.view}
        progress={progress}
        tone={frame.tone}
      />
    </View>
  )
}

export function TurnChartGallery({ modes = ['dark', 'light'] }: { modes?: ThemeMode[] }) {
  return (
    <View className="gap-stack-lg">
      {GALLERY.map((section) => (
        <View key={section.title} className="gap-stack-sm">
          <Typography variant="h6">{section.title}</Typography>
          <View className="flex-row flex-wrap gap-stack-md">
            {modes.map((mode) => (
              <ThemeFrame
                key={mode}
                mode={mode}
                className="flex-row flex-wrap gap-stack-md p-gutter-sm"
              >
                {section.frames.map((frame) => (
                  <Frame key={frame.key} frame={frame} mode={mode} />
                ))}
              </ThemeFrame>
            ))}
          </View>
        </View>
      ))}
    </View>
  )
}
