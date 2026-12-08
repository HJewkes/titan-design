// Synthetic readings for the turn chart lab. Every series is generated from a seed: nothing here
// comes from anyone's real measurements. The generator is the prototype's, so the same seeds give
// the same readings and the geometry can be compared with it.
import { seededRandom } from '../../components/ui/charts/kit/seededRandom'
import type { LabTurnSeries } from './TurnChart'
import type { IntervalPoint, TurnPeriod } from './geometry/types'

export const DAY_MS = 86_400_000
/** The synthetic "today". Any fixed date works. */
export const FOCUS_DAY = Date.UTC(2026, 5, 15, 12)

interface SeriesShape {
  seed: number
  days: number
  ahead: number
  /** Centre of the band on day offset `d` (0 is the focus day, negative is the past). */
  centre: (d: number) => number
  halfWidth: (d: number) => number
  /** Share of the half-width taken by the inner interval; 0 leaves a plain band. */
  inner: number
  noise: number
  /** Where the readings sit inside the band, -1 (low edge) to 1 (high edge). */
  bias: number
  /** Day offsets whose reading is pushed outside the interval. */
  outliers: Record<number, number>
}

function reading(shape: SeriesShape, d: number, drift: number): IntervalPoint {
  const centre = shape.centre(d)
  const half = shape.halfWidth(d)
  const y = centre + half * (shape.bias + drift) + (shape.outliers[d] ?? 0) * half
  const nested =
    shape.inner > 0
      ? { innerLow: centre - half * shape.inner, innerHigh: centre + half * shape.inner }
      : {}
  return {
    x: FOCUS_DAY + d * DAY_MS,
    y: d > 0 ? null : y,
    low: centre - half,
    high: centre + half,
    ...nested,
  }
}

function makeSeries(shape: SeriesShape): IntervalPoint[] {
  const random = seededRandom(shape.seed)
  let drift = 0
  const points: IntervalPoint[] = []
  for (let d = -shape.days; d <= shape.ahead; d++) {
    drift = drift * 0.72 + (random() - 0.5) * shape.noise
    points.push(reading(shape, d, drift))
  }
  return points
}

/** Three nested zones with daily readings and a five-day projection. */
export const zonedPoints = makeSeries({
  seed: 11,
  days: 44,
  ahead: 5,
  centre: (d) => 62 + 9 * Math.cos((d + 31) / 9.5) - d * 0.12 + 5 * Math.exp(-(((d + 6) / 5) ** 2)),
  halfWidth: (d) => 11 + 2.5 * Math.sin(d / 7) + (d > 0 ? d * 0.5 : 0),
  inner: 0.52,
  noise: 0.5,
  bias: -0.45,
  outliers: { [-9]: 1.75, [-8]: 1.5 },
})

const pairShape = (seed: number, centre: (d: number) => number, half: number, bias: number) =>
  makeSeries({
    seed,
    days: 60,
    ahead: 0,
    centre,
    halfWidth: (d) => half + 0.6 * Math.cos(d / 8),
    inner: 0.45,
    noise: 0.5,
    bias,
    outliers: {},
  })

export const crossA = pairShape(
  41,
  (d) => 29 + 6 * Math.tanh((d + 16) / 9) + 0.8 * Math.sin(d / 4),
  4,
  0.1
)
export const crossB = pairShape(
  43,
  (d) => 30 - 5 * Math.tanh((d + 16) / 11) + 0.8 * Math.cos(d / 5),
  4.5,
  -0.15
)

/**
 * About five and a half years of daily readings with a slow drift, seasonal swing and a few
 * readings outside their interval: the shape of a long weight trend, with made-up numbers.
 */
export const longPoints = makeSeries({
  seed: 7,
  days: 1999,
  ahead: 0,
  centre: (d) => 76 + 3 * Math.sin(d / 260) + 1.2 * Math.cos(d / 58) + d * 0.0012,
  halfWidth: (d) => 1.3 + 0.25 * Math.sin(d / 90),
  inner: 0.5,
  noise: 0.7,
  bias: 0,
  outliers: { [-30]: 1.6, [-400]: -1.8, [-1200]: 1.7 },
})

export const SHORT_PERIODS: TurnPeriod[] = [
  { id: '10d', label: '10 days', span: 9.6 * DAY_MS },
  { id: '30d', label: '30 days', span: 29.3 * DAY_MS },
]

export const LONG_PERIODS: TurnPeriod[] = [
  { id: '3m', label: '3 months', span: 92 * DAY_MS },
  { id: '1y', label: '1 year', span: 365 * DAY_MS },
  { id: 'all', label: 'All', span: 'all' },
]

export type FixtureKey = 'zones' | 'two' | 'long' | 'single' | 'empty'

export interface TurnFixture {
  label: string
  series: LabTurnSeries[]
  periods: TurnPeriod[]
}

const lastReading = zonedPoints.filter((p) => p.y !== null).slice(-1)

export const FIXTURES: Record<FixtureKey, TurnFixture> = {
  zones: {
    label: 'One series, nested bands',
    series: [{ id: 'estimate', label: 'Estimate', points: zonedPoints }],
    periods: SHORT_PERIODS,
  },
  two: {
    label: 'Two series, crossing',
    series: [
      { id: 'a', label: 'Group A', points: crossA },
      { id: 'b', label: 'Group B', points: crossB },
    ],
    periods: SHORT_PERIODS,
  },
  long: {
    label: '2,000 daily readings: 3M, 1Y, All',
    series: [{ id: 'trend', label: 'Trend', points: longPoints }],
    periods: LONG_PERIODS,
  },
  single: {
    label: 'One reading',
    series: [{ id: 'estimate', label: 'Estimate', points: lastReading }],
    periods: SHORT_PERIODS,
  },
  empty: {
    label: 'No readings',
    series: [{ id: 'estimate', label: 'Estimate', points: [] }],
    periods: SHORT_PERIODS,
  },
}
