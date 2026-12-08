import { describe, expect, it } from 'vitest'

import { FIXTURES, LONG_PERIODS, longPoints, zonedPoints } from '../turn-chart-fixtures'
import { frameAt } from './frame'
import { layoutFor } from './layout'
import { buildModel, resolveSpans, sameData } from './model'
import { scalesAt } from './scales'
import { prepareScene, type Scene } from './scene'
import { tickFade } from './timeline'
import type { Frame, TurnPeriod, TurnSeries } from './types'

const WIDTH = 330

function sceneFor(series: TurnSeries[], periods: TurnPeriod[]): Scene {
  const model = buildModel(series)
  return prepareScene(model, layoutFor(WIDTH), {
    spans: resolveSpans(periods, model),
    maxGap: Infinity,
    minTickGap: 48,
    formatTick: (t) => new Date(t).toISOString().slice(0, 10),
    formatValue: String,
  })
}

const long = sceneFor([{ id: 'trend', label: 'Trend', points: longPoints }], LONG_PERIODS)
const ALL = 2
const THREE_MONTHS = 0

/** Vertices in a frame's lines and band outlines: what a frame costs to draw. */
const vertexCount = (frame: Frame): number =>
  frame.series.reduce(
    (sum, s) =>
      sum +
      s.line.path.length +
      s.line.dots.length +
      s.tail.zones.reduce((n, z) => n + z.path.length, 0) +
      s.body.runs.reduce((n, r) => n + r.zones.reduce((m, z) => m + z.path.length, 0), 0),
    0
  )

describe('long periods', () => {
  it('draws All from bins, at no more than a couple of vertices per pixel', () => {
    const frame = frameAt(long, { turn: 0, zoom: ALL })

    expect(long.levels.length).toBeGreaterThan(1)
    expect(vertexCount(frame)).toBeLessThan(WIDTH * 8)
  })

  it('drops the dots at All and brings them back by 3 months on a wide chart', () => {
    const wide = prepareScene(buildModel(FIXTURES.long.series), layoutFor(700), long.options)

    const all = frameAt(long, { turn: 0, zoom: ALL }).series[0]!
    const close = frameAt(wide, { turn: 0, zoom: THREE_MONTHS }).series[0]!

    expect(all.line.dotOpacity).toBe(0)
    expect(close.line.dotOpacity).toBe(1)
    expect(close.line.dots.filter((d) => !d.outside).length).toBeGreaterThan(80)
  })

  it('keeps every reading outside its interval as a ring at All', () => {
    const frame = frameAt(long, { turn: 0, zoom: ALL }).series[0]!

    expect(frame.line.dots.filter((d) => d.outside).length).toBe(long.bands[0]!.outliers.length)
  })

  it('cuts on the raw readings, so the single view is the same at every period', () => {
    const fromAll = frameAt(long, { turn: 1, zoom: ALL }).series[0]!.face
    const fromThreeMonths = frameAt(long, { turn: 1, zoom: THREE_MONTHS }).series[0]!.face

    fromAll.segments.forEach((segment, i) => {
      expect(segment.from).toBeCloseTo(fromThreeMonths.segments[i]!.from, 6)
      expect(segment.to).toBeCloseTo(fromThreeMonths.segments[i]!.to, 6)
    })
  })
})

describe('periods', () => {
  it('zooms between neighbouring periods, not only the first and last', () => {
    const [threeMonths, year, all] = long.basis.spans.map((s) => s.pxPerUnit)
    const between = scalesAt(long.basis, 1.5).pxPerUnit

    expect(between).toBeLessThan(year!)
    expect(between).toBeGreaterThan(all!)
    expect(scalesAt(long.basis, 0).pxPerUnit).toBe(threeMonths)
  })

  it('labels the focus in every period and never repeats a label', () => {
    for (const set of long.ticks) {
      expect(set.times[set.times.length - 1]).toBe(set.focusT)
      expect(new Set(set.labels).size).toBe(set.labels.length)
    }
  })
})

describe('tick fade', () => {
  it('shows every label at rest however many there are', () => {
    for (const count of [5, 10, 14, 30]) {
      const atRest = Array.from({ length: count }, (_, i) => tickFade(0, i, count))
      expect(Math.min(...atRest)).toBe(1)
    }
  })
})

describe('same data', () => {
  it('treats a copy of the readings in new objects as the same data', () => {
    const series = [{ id: 'a', label: 'A', points: zonedPoints }]
    const copy = [{ id: 'a', label: 'A', points: zonedPoints.map((p) => ({ ...p })) }]

    expect(sameData(series, copy)).toBe(true)
    expect(sameData(series, [{ ...copy[0]!, label: 'B' }])).toBe(false)
  })
})
