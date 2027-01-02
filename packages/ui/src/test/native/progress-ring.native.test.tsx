// The progress ring as a native bundle mounts it, alone and inside the rest timer.
import { render } from '@testing-library/react'
import { RestTimer } from '../../components/custom/Workout/RestTimer'
import { CircularProgress } from '../../components/ui/progress'
import { hostProps, propsOf, webElements } from './react-native-stub'

const SIZE = 180
const STROKE = 8
const CIRCUMFERENCE = Math.PI * (SIZE - STROKE)
const rest = { totalSeconds: 90, onSkip: () => {}, onAddTime: () => {}, visible: true }

/** Share of the circle the arc covers; the arc is the last circle drawn. */
function arcShare(): number {
  const { strokeDasharray, strokeDashoffset } = propsOf('RNSVGCircle')
  const [dash] = strokeDasharray as (number | string)[]
  expect(Number(dash)).toBeCloseTo(CIRCUMFERENCE)
  return 1 - Number(strokeDashoffset) / CIRCUMFERENCE
}

beforeEach(() => hostProps.clear())

describe('CircularProgress on native', () => {
  it('draws the arc for its value, from twelve o’clock', () => {
    const { container } = render(<CircularProgress value={25} size={SIZE} strokeWidth={STROKE} />)
    expect(webElements(container)).toEqual([])
    expect(arcShare()).toBeCloseTo(0.25)
    // A quarter turn back about the centre: x = y', y = size - x'.
    const matrix = propsOf('RNSVGCircle').matrix as number[]
    expect(matrix.map((n) => Math.round(n) + 0)).toEqual([0, -1, 1, 0, 0, SIZE])
  })

  it('reports a share of 1 in whole percent, since the platform keeps only integers', () => {
    render(<CircularProgress value={0.534} max={1} testID="ring" />)
    expect(propsOf('ring').accessibilityValue).toEqual({ min: 0, max: 100, now: 53 })
  })

  it('reports no value while indeterminate', () => {
    render(<CircularProgress isIndeterminate testID="ring" />)
    expect(propsOf('ring').accessibilityValue).toEqual({ min: 0, max: 100, now: undefined })
  })
})

describe('RestTimer ring on native', () => {
  it('drains as the rest runs and fills when it ends', () => {
    const { container, rerender } = render(
      <RestTimer {...rest} variant="ring" size={SIZE} elapsedMs={30_000} />
    )
    expect(webElements(container)).toEqual([])
    expect(container.textContent).toContain('1:00')
    expect(arcShare()).toBeCloseTo(2 / 3)
    rerender(<RestTimer {...rest} variant="ring" size={SIZE} elapsedMs={90_000} />)
    expect(container.textContent).toContain('GO')
    expect(arcShare()).toBeCloseTo(1)
  })
})
