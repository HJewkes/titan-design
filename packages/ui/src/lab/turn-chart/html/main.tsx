// The owner's review page: the live chart with its settings, then every state as pinned frames.
// Built into one HTML file by vite.config.mjs beside it.
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { View } from 'react-native'

import '../../../theme/global.css'
import { Surface } from '../../../components/ui/surface'
import { Tab, TabList, Tabs } from '../../../components/ui/tabs'
import { Typography } from '../../../components/ui/typography'
import type { ThemeMode } from '../../../theme/tokens/semantic'
import { ThemeFrame } from '../ThemeFrame'
import { FIXTURES, type FixtureKey } from '../turn-chart-fixtures'
import { TurnChartCard } from '../TurnChartCard'
import { PHONE_CARD, TurnChartGallery, WIDE_CARD } from '../TurnChartGallery'
import type { ZoneTone } from '../turnChartPalette'

interface Settings {
  fixture: FixtureKey
  theme: ThemeMode
  card: number
  tone: ZoneTone
  speed: number
  animate: boolean
  /** Held turn position, for scripted stills and timing; undefined leaves it live. */
  progress?: number
}

const INITIAL: Settings = {
  fixture: 'zones',
  theme: 'dark',
  card: PHONE_CARD,
  tone: 'titan',
  speed: 1,
  animate: true,
}

declare global {
  interface Window {
    turnLab?: { set: (next: Partial<Settings>) => void }
  }
}

interface PickerProps<T> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

function Picker<T>({ label, options, value, onChange }: PickerProps<T>) {
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  )
  return (
    <View className="gap-stack-xs">
      <Typography variant="microLabel" color="secondary">
        {label}
      </Typography>
      <Tabs
        variant="soft-rounded"
        index={index}
        onChange={(i) => onChange(options[i]?.value ?? value)}
      >
        <TabList>
          {options.map((o) => (
            <Tab key={o.label}>{o.label}</Tab>
          ))}
        </TabList>
      </Tabs>
    </View>
  )
}

function Controls({ s, set }: { s: Settings; set: (next: Partial<Settings>) => void }) {
  return (
    <View className="flex-row flex-wrap gap-stack-md">
      <Picker<FixtureKey>
        label="Data"
        value={s.fixture}
        onChange={(fixture) => set({ fixture })}
        options={[
          { value: 'zones', label: 'One series' },
          { value: 'two', label: 'Two series' },
          { value: 'long', label: '2,000 readings' },
          { value: 'single', label: 'One reading' },
          { value: 'empty', label: 'Empty' },
        ]}
      />
      <Picker<ThemeMode>
        label="Theme"
        value={s.theme}
        onChange={(theme) => set({ theme })}
        options={[
          { value: 'dark', label: 'Dark' },
          { value: 'light', label: 'Light' },
        ]}
      />
      <Picker
        label="Width"
        value={s.card}
        onChange={(card) => set({ card })}
        options={[
          { value: PHONE_CARD, label: 'Phone' },
          { value: WIDE_CARD, label: 'Wide' },
        ]}
      />
      <Picker<ZoneTone>
        label="Zones"
        value={s.tone}
        onChange={(tone) => set({ tone })}
        options={[
          { value: 'titan', label: 'Titan washes' },
          { value: 'faithful', label: 'Prototype tones' },
        ]}
      />
      <Picker
        label="Speed"
        value={s.speed}
        onChange={(speed) => set({ speed })}
        options={[
          { value: 1, label: '1x' },
          { value: 0.5, label: '0.5x' },
          { value: 0.25, label: '0.25x' },
        ]}
      />
      <Picker
        label="Motion"
        value={s.animate}
        onChange={(animate) => set({ animate })}
        options={[
          { value: true, label: 'Full' },
          { value: false, label: 'Reduced' },
        ]}
      />
    </View>
  )
}

function App() {
  const [s, setS] = useState<Settings>(INITIAL)
  const set = (next: Partial<Settings>) => setS((prev) => ({ ...prev, ...next }))
  useEffect(() => {
    window.turnLab = { set: (next) => setS((prev) => ({ ...prev, ...next })) }
  }, [])
  return (
    <Surface theme="dark" level="base" className="min-h-screen gap-stack-lg p-gutter-md">
      <View className="gap-stack-xs">
        <Typography variant="h4">Turn chart, titan lab version</Typography>
        <Typography variant="body2" color="secondary">
          Synthetic data. Use the period tabs, the arrow keys (click the chart first), or drag the
          chart sideways.
        </Typography>
      </View>
      <Controls s={s} set={set} />
      <ThemeFrame mode={s.theme} className="items-start p-gutter-md" testID="live">
        <View style={{ width: s.card }}>
          <TurnChartCard
            key={`${s.fixture}-${String(s.card)}`}
            fixture={FIXTURES[s.fixture]}
            title="Estimate"
            tone={s.tone}
            speed={s.speed}
            animate={s.animate}
            progress={s.progress}
          />
        </View>
      </ThemeFrame>
      <TurnChartGallery />
    </Surface>
  )
}

const root = document.getElementById('root')
if (root) createRoot(root).render(<App />)
