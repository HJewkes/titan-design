import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { axe } from 'jest-axe'
import { TimerReadout } from './TimerReadout'
import { getSemanticColors } from '../../../theme/tokens/semantic'
import { HistoryIcon } from '../../icons'
import { Surface } from '../../ui/surface'

// Light status-live-muted equals dark, so light is swapped for another token to prove the mode is read.
vi.mock('../../../theme/tokens/semantic', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../theme/tokens/semantic')>()
  const light = actual.getSemanticColors('light')
  const probeLight = { ...light, 'status-live-muted': light['status-info'] }
  return {
    ...actual,
    getSemanticColors: (mode: 'dark' | 'light') =>
      mode === 'light' ? probeLight : actual.getSemanticColors(mode),
  }
})

const semantic = getSemanticColors('dark')
const LIVE_GREEN = semantic['status-live-muted']
const SECONDARY = semantic['text-secondary']
const TERTIARY = semantic['text-tertiary']

afterEach(() => {
  vi.useRealTimers()
})

describe('TimerReadout', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <TimerReadout mode="up" elapsedMs={42 * 1000} durationMs={60 * 60000} showTotal running />
    )
    expect(await axe(container)).toHaveNoViolations()
  })

  it('renders elapsed mm:ss from a controlled up-timer', () => {
    render(<TimerReadout mode="up" elapsedMs={65 * 1000} />)
    expect(screen.getByTestId('timer-readout-current')).toHaveTextContent('1:05')
  })

  it('draws the default glyph as an icon, not a character a font may lack', () => {
    render(<TimerReadout elapsedMs={65 * 1000} />)
    expect(screen.getByTestId('timer-readout-glyph').querySelector('svg')).toBeInTheDocument()
    expect(screen.getByRole('timer').textContent).toBe('1:05')
  })

  it('accepts an icon of its own', () => {
    render(<TimerReadout elapsedMs={0} glyph={<HistoryIcon title="Past" />} />)
    expect(screen.getByRole('img', { name: 'Past' })).toBeInTheDocument()
  })

  it('accepts a custom glyph', () => {
    render(<TimerReadout elapsedMs={0} glyph="◷" />)
    expect(screen.getByTestId('timer-readout-glyph')).toHaveTextContent('◷')
  })

  it('shows the current value in live green while running', () => {
    render(<TimerReadout mode="up" elapsedMs={0} running />)
    expect(screen.getByTestId('timer-readout-current')).toHaveStyle({ color: LIVE_GREEN })
    const icon = screen.getByTestId('timer-readout-glyph').querySelector('svg')
    expect(icon).toHaveAttribute('stroke', LIVE_GREEN)
  })

  it('shows the live green from the light status-live-muted token on a light surface', () => {
    const lightLive = getSemanticColors('light')['status-live-muted']
    expect(lightLive).not.toBe(LIVE_GREEN)
    render(
      <Surface theme="light">
        <TimerReadout mode="up" elapsedMs={0} running />
      </Surface>
    )
    expect(screen.getByTestId('timer-readout-current')).toHaveStyle({ color: lightLive })
  })

  it('shows the current value in secondary when paused', () => {
    render(<TimerReadout mode="up" elapsedMs={0} running={false} />)
    expect(screen.getByTestId('timer-readout-current')).toHaveStyle({ color: SECONDARY })
  })

  it('shows remaining time in down mode', () => {
    render(<TimerReadout mode="down" durationMs={90 * 1000} elapsedMs={27 * 1000} running />)
    expect(screen.getByTestId('timer-readout-current')).toHaveTextContent('1:03')
  })

  it('appends the total in dim tertiary when showTotal is set', () => {
    render(
      <TimerReadout mode="up" elapsedMs={42 * 1000} durationMs={60 * 60000} showTotal running />
    )
    const total = screen.getByTestId('timer-readout-total')
    expect(total).toHaveTextContent('/ 60:00')
    expect(total).toHaveStyle({ color: TERTIARY })
  })

  it('omits the total when showTotal is false', () => {
    render(<TimerReadout mode="up" elapsedMs={0} durationMs={60000} />)
    expect(screen.queryByTestId('timer-readout-total')).toBeNull()
  })

  it('self-ticks once per second while running with autoTick', () => {
    vi.useFakeTimers()
    render(<TimerReadout mode="up" autoTick running />)
    expect(screen.getByTestId('timer-readout-current')).toHaveTextContent('0:00')

    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.getByTestId('timer-readout-current')).toHaveTextContent('0:03')
  })
})
