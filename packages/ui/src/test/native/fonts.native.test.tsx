// Every piece of text a native bundle draws names a font the phone can match: one plain name.
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { GoalTrajectoryChart } from '../../components/custom/Workout/GoalTrajectoryChart'
import { RestTimer } from '../../components/custom/Workout/RestTimer'
import { hostProps, StyleSheet } from './react-native-stub'

const rest = { totalSeconds: 90, elapsedMs: 0, onSkip: () => {}, onAddTime: () => {} }
const goal = {
  expected: [
    { weekIndex: 1, low: 175, high: 175 },
    { weekIndex: 6, low: 185, high: 195 },
  ],
  committed: 185,
  stretch: 195,
  actuals: [{ weekIndex: 1, value: 175 }],
  weeks: [{ index: 1 }, { index: 6 }],
  currentWeek: 4,
  status: 'on_track' as const,
  width: 600,
  height: 300,
}

/** The fonts named inline, in a style or on an svg label. */
function fonts(): string[] {
  const named = [...hostProps.values()].flat().flatMap((props) => {
    const style = StyleSheet.flatten(props.style) as { fontFamily?: string } | undefined
    const svgFont = props.font as { fontFamily?: string } | undefined
    return [style?.fontFamily, svgFont?.fontFamily]
  })
  return [...new Set(named.filter((font) => font !== undefined))].sort()
}

beforeEach(() => hostProps.clear())

it.each<[string, ReactElement, string[]]>([
  ['the rest bar', <RestTimer key="b" {...rest} visible />, ['Inter', 'Space Grotesk']],
  [
    'the rest ring',
    <RestTimer key="r" {...rest} visible variant="ring" />,
    ['Inter', 'Space Grotesk'],
  ],
  ['the goal chart’s svg labels', <GoalTrajectoryChart key="g" {...goal} />, ['Inter']],
])('names only plain fonts in %s', (_name, piece, expected) => {
  render(piece)
  expect(fonts()).toEqual(expected)
})
