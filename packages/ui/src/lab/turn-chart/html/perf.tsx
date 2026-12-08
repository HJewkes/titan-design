// Timing page for the lab turn chart, measured the way the prototype's own timing page measures:
// one scrub frame through the component (geometry, React render, commit) with flushSync, 40 frames,
// median of 3 batches. `?data=zones|two|long`. Driven by a headless browser: window.perf.bench().
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

import '../../../theme/global.css'
import { frameAt } from '../geometry/frame'
import { layoutFor } from '../geometry/layout'
import { buildModel, resolveSpans } from '../geometry/model'
import { prepareScene } from '../geometry/scene'
import { FIXTURES, type FixtureKey } from '../turn-chart-fixtures'
import { TurnChart } from '../TurnChart'

const WIDTH = 412
const BATCHES = 3
const GEOMETRY_CALLS = 60
const SCRUB_FRAMES = 40

const key = (new URLSearchParams(window.location.search).get('data') ?? 'zones') as FixtureKey
const fixture = FIXTURES[key]
const longest = fixture.periods.length - 1

const median = (values: number[]): number =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!

function perCall(calls: number, run: (i: number) => void): number {
  for (let i = 0; i < 10; i++) run(i % calls)
  const batches = Array.from({ length: BATCHES }, () => {
    const start = performance.now()
    for (let i = 0; i < calls; i++) run(i)
    return (performance.now() - start) / calls
  })
  return median(batches)
}

function geometry(): (turn: number) => void {
  const model = buildModel(fixture.series)
  const scene = prepareScene(model, layoutFor(WIDTH), {
    spans: resolveSpans(fixture.periods, model),
    maxGap: Infinity,
    minTickGap: 48,
    formatTick: String,
    formatValue: String,
  })
  return (turn) => frameAt(scene, { turn, zoom: longest })
}

function Chart({ progress }: { progress: number }) {
  return (
    <TurnChart
      series={fixture.series}
      periods={fixture.periods}
      view="reading"
      progress={progress}
      width={WIDTH}
      metricLabel="Timing chart"
    />
  )
}

// No ThemeFrame here: every frame re-renders this whole tree, and a page re-renders only the chart.
function bench() {
  const frame = geometry()
  const host = document.getElementById('root')!
  const root = createRoot(host)
  const scrub = perCall(SCRUB_FRAMES, (i) =>
    flushSync(() => root.render(<Chart progress={i / (SCRUB_FRAMES - 1)} />))
  )
  root.unmount()
  return {
    data: key,
    geometryTurn: perCall(GEOMETRY_CALLS, (i) => frame(i / (GEOMETRY_CALLS - 1))),
    scrub,
  }
}

declare global {
  interface Window {
    perf?: { bench: typeof bench }
  }
}

window.perf = { bench }
