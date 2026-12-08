import { fireEvent, render, screen } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'
import { describe, expect, it, vi } from 'vitest'

import { FIXTURES } from './turn-chart-fixtures'
import { TurnChart, type TurnChartProps } from './TurnChart'

expect.extend(toHaveNoViolations)

const props = (extra: Partial<TurnChartProps> = {}): TurnChartProps => ({
  series: FIXTURES.zones.series,
  periods: FIXTURES.zones.periods,
  width: 360,
  metricLabel: 'Estimate',
  animate: false,
  ...extra,
})

describe('TurnChart (lab)', () => {
  it('names the chart with the metric and a summary of the period shown', () => {
    render(<TurnChart {...props({ view: '30d' })} />)

    const chart = screen.getByTestId('turn-chart')
    expect(chart.getAttribute('aria-label')).toMatch(/^Estimate\. \d+ readings, /)
  })

  it('summarises the single reading in the single view', () => {
    render(<TurnChart {...props({ view: 'reading' })} />)

    expect(screen.getByTestId('turn-chart').getAttribute('aria-label')).toMatch(/Single reading\./)
  })

  it('asks for the next closer view on the right arrow, and the single view on End', () => {
    const onViewChange = vi.fn()
    render(<TurnChart {...props({ view: '30d', onViewChange })} />)
    const chart = screen.getByTestId('turn-chart')

    fireEvent.keyDown(chart, { key: 'ArrowRight' })
    fireEvent.keyDown(chart, { key: 'End' })

    expect(onViewChange.mock.calls).toEqual([['10d'], ['reading']])
  })

  it('stays put when a controlled page ignores what it asks for', () => {
    render(<TurnChart {...props({ view: '30d', onViewChange: () => undefined })} />)
    const chart = screen.getByTestId('turn-chart')

    fireEvent.keyDown(chart, { key: 'End' })

    expect(chart.getAttribute('aria-label')).not.toMatch(/Single reading/)
  })

  it('renders a named placeholder with no readings', () => {
    render(<TurnChart {...props({ series: FIXTURES.empty.series })} />)

    expect(screen.getByTestId('turn-chart-empty').getAttribute('aria-label')).toBe(
      'Estimate: no readings yet.'
    )
  })

  it('has no accessibility violations', async () => {
    const { container } = render(
      <TurnChart {...props({ view: '30d', onViewChange: () => undefined })} />
    )

    expect(await axe(container)).toHaveNoViolations()
  })
})
