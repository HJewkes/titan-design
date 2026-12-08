// The turn chart as a page would hold it: a Card with the metric's name, a period control and the
// chart at the card's content width. Lab composition only.
import { useState } from 'react'
import { View, type LayoutChangeEvent } from 'react-native'

import { Card } from '../../components/ui/card'
import { Tab, TabList, Tabs } from '../../components/ui/tabs'
import { Typography } from '../../components/ui/typography'
import { READING_VIEW, type TurnView } from './geometry/types'
import { TurnChart, type TurnChartProps } from './TurnChart'
import type { TurnFixture } from './turn-chart-fixtures'
import type { ZoneTone } from './turnChartPalette'

export interface TurnChartCardProps {
  fixture: TurnFixture
  title: string
  /** Pins the view; omitted, the card's tabs, keys and drag move it. */
  view?: TurnView
  progress?: number
  tone?: ZoneTone
  animate?: boolean
  speed?: number
  /** Fixed chart width; omitted, the card measures its content box. */
  width?: number
  chartProps?: Partial<TurnChartProps>
}

/** Periods longest first, then the single reading: the order the keyboard steps in. */
function tabViews(fixture: TurnFixture): { view: TurnView; label: string }[] {
  const periods = [...fixture.periods].reverse().map((p) => ({ view: p.id, label: p.label }))
  return [...periods, { view: READING_VIEW, label: 'Latest' }]
}

function PeriodTabs({
  fixture,
  view,
  onChange,
}: {
  fixture: TurnFixture
  view: TurnView
  onChange: (view: TurnView) => void
}) {
  const views = tabViews(fixture)
  const index = Math.max(
    0,
    views.findIndex((v) => v.view === view)
  )
  return (
    <Tabs variant="soft-rounded" index={index} onChange={(i) => onChange(views[i]?.view ?? view)}>
      <TabList>
        {views.map((v) => (
          <Tab key={v.view}>{v.label}</Tab>
        ))}
      </TabList>
    </Tabs>
  )
}

export function TurnChartCard({
  fixture,
  title,
  view,
  width,
  chartProps,
  ...pins
}: TurnChartCardProps) {
  const longest = fixture.periods[fixture.periods.length - 1]?.id ?? READING_VIEW
  const [own, setOwn] = useState<TurnView>(view ?? longest)
  const [measured, setMeasured] = useState(0)
  const shown = view ?? own
  const chartWidth = width ?? measured
  const onLayout = (e: LayoutChangeEvent) => setMeasured(Math.floor(e.nativeEvent.layout.width))
  return (
    <Card elevation={1} className="gap-stack-md p-inset-lg">
      <View className="flex-row flex-wrap items-center justify-between gap-stack-sm">
        <Typography variant="subtitle2">{title}</Typography>
        {fixture.series.some((s) => s.points.length > 0) && (
          <PeriodTabs fixture={fixture} view={shown} onChange={setOwn} />
        )}
      </View>
      <View onLayout={onLayout}>
        {chartWidth > 0 && (
          <TurnChart
            series={fixture.series}
            periods={fixture.periods}
            view={shown}
            onViewChange={setOwn}
            width={chartWidth}
            metricLabel={title}
            {...pins}
            {...chartProps}
          />
        )}
      </View>
    </Card>
  )
}
