// The goal charts as a native bundle mounts them: their gradients, clips, filter and words all
// come from react-native-svg, and each `url(#id)` must name something the same chart defines.
import { render } from '@testing-library/react'
import type { MockInstance } from 'vitest'
import {
  GoalTrajectoryChart,
  GoalTrajectoryTreatment,
} from '../../components/custom/Workout/GoalTrajectoryChart'
import { GoalWeekColumnsChart } from '../../components/custom/Workout/GoalWeekColumnsChart'
import { DEPTH } from '../../components/custom/Workout/GoalTrajectoryPlotDefs'
import { SetLossStrip } from '../../components/custom/Workout/SetLossStrip'
import { hostProps, propsOf, webElements } from './react-native-stub'

const actuals = [
  { weekIndex: 1, value: 175 },
  { weekIndex: 3, value: 181, isPR: true },
]
const chart = {
  expected: [
    { weekIndex: 1, low: 175, high: 175 },
    { weekIndex: 6, low: 185, high: 195 },
  ],
  committed: 185,
  stretch: 195,
  actuals,
  weeks: [{ index: 1 }, { index: 5, isDeload: true }, { index: 6 }],
  nextTarget: { weekIndex: 4, value: 183, label: 'next' },
  currentWeek: 4,
  status: 'on_track' as const,
  width: 600,
  height: 300,
}
const mini = {
  actuals,
  committed: 185,
  goalWeek: 6,
  currentWeek: 4,
  status: 'behind' as const,
  width: 400,
  height: 64,
}

const allProps = () => [...hostProps.values()].flat()

/** Ids the drawing points at, by fill, clip or filter. */
function referenced(): string[] {
  const refs = allProps().flatMap(({ fill, clipPath, filter }) => [
    (fill as { brushRef?: string } | null | undefined)?.brushRef,
    clipPath as string | undefined,
    filter as string | undefined,
  ])
  return [...new Set(refs.filter((ref) => ref !== undefined))].sort()
}

function defined(): string[] {
  const names = ['LinearGradient', 'ClipPath', 'Pattern', 'Filter'].flatMap(
    (element) => hostProps.get(`RNSVG${element}`) ?? []
  )
  return [...new Set(names.map(({ name }) => name as string))].sort()
}

/** Opacity of a gradient's first stop, which react-native-svg packs into the colour's top byte. */
function firstStopAlpha(idPrefix: string): number {
  const gradient = hostProps
    .get('RNSVGLinearGradient')
    ?.find(({ name }) => String(name).startsWith(idPrefix))?.gradient as number[]
  return (gradient[1] >>> 24) / 255
}

let warn: MockInstance<typeof console.warn>

beforeEach(() => {
  hostProps.clear()
  warn = vi.spyOn(console, 'warn')
})

afterEach(() => warn.mockRestore())

describe('goal charts on native', () => {
  it.each([
    { name: 'the trajectory chart', refs: 6, draw: () => <GoalTrajectoryChart {...chart} /> },
    {
      name: 'a calibrating chart',
      refs: 5,
      draw: () => <GoalTrajectoryChart {...chart} status="calibrating" />,
    },
    {
      name: 'a band fading across',
      refs: 5,
      draw: () => (
        <GoalTrajectoryTreatment bandFade="across-20">
          <GoalTrajectoryChart {...chart} />
        </GoalTrajectoryTreatment>
      ),
    },
    { name: 'the week columns', refs: 3, draw: () => <GoalWeekColumnsChart {...mini} /> },
    {
      name: 'a set with no velocity',
      refs: 1,
      draw: () => (
        <SetLossStrip
          sets={[{ index: 1, purpose: 'working', lossPct: null, reps: 8, loadLabel: '100' }]}
        />
      ),
    },
  ])('$name draws only native elements and finds every def it points at', ({ draw, refs }) => {
    const { container } = render(draw())
    expect(webElements(container)).toEqual([])
    expect(referenced().length).toBeGreaterThanOrEqual(refs)
    expect(defined()).toEqual(expect.arrayContaining(referenced()))
    // react-native-svg warns when it drops a colour, stop, clip or filter it cannot read.
    expect(warn).not.toHaveBeenCalled()
  })

  it('shades the band with all three gradient stops', () => {
    render(<GoalTrajectoryChart {...chart} />)
    const band = hostProps
      .get('RNSVGLinearGradient')
      ?.find(({ name }) => String(name).startsWith('gtc-band-fill'))
    expect((band?.gradient as number[]).filter((_, i) => i % 2 === 0)).toEqual([0, 0.5, 1])
  })

  it.each([
    { name: 'the trajectory chart', draw: () => <GoalTrajectoryChart {...chart} /> },
    { name: 'the week columns', draw: () => <GoalWeekColumnsChart {...mini} /> },
  ])('shades the plane of $name at the strength the web draws', ({ draw }) => {
    render(draw())
    expect(firstStopAlpha('gtc-top')).toBeCloseTo(DEPTH.topInner.opacity, 2)
    expect(firstStopAlpha('gtc-left')).toBeCloseTo(DEPTH.leftInner.opacity, 2)
  })

  it('draws the finished line and points at once', () => {
    render(<GoalTrajectoryChart {...chart} />)
    expect(propsOf('goal-trajectory-chart-actual-line').strokeDasharray ?? null).toBeNull()
    expect(allProps().filter(({ opacity }) => opacity === 0)).toEqual([])
  })

  it('sets the axis words in one font', () => {
    render(<GoalTrajectoryChart {...chart} />)
    expect(propsOf('goal-trajectory-chart-week-label').font).toMatchObject({
      fontFamily: 'Inter',
      textAnchor: 'middle',
    })
  })
})
