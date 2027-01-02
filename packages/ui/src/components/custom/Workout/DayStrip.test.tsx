import { fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { capturedByNode } from '../../../test/classname-capture'
import { DayStrip, type DayStripDay } from './DayStrip'

const monday: DayStripDay = {
  id: 'mon',
  day: 'Mon',
  name: 'Upper',
  status: 'planned',
  label: 'Monday, Upper A, planned',
}
const rest: DayStripDay = { id: 'tue', day: 'Tue', name: 'Rest', label: 'Tuesday, Rest' }
const classesOf = (element: Element) => (capturedByNode.get(element) ?? '').split(/\s+/)
const tile = (label: string) => screen.getByLabelText(label)

describe('DayStrip', () => {
  it('opens the day that is pressed', () => {
    const onPress = vi.fn()
    render(<DayStrip days={[{ ...monday, onPress }, rest]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Monday, Upper A, planned' }))
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('only reads a day that has nothing to open', () => {
    render(<DayStrip days={[monday, rest]} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('img', { name: 'Tuesday, Rest' })).toBeInTheDocument()
  })

  it.each([
    ['done', 'bg-status-success', 'done'],
    ['today', 'bg-brand-primary', null],
    ['missed', 'bg-status-warning', 'missed'],
    ['skipped', 'bg-hairline-strong', 'skipped'],
    ['planned', 'bg-hairline-strong', null],
  ] as const)('marks a %s workout with %s and says %s', (status, edge, note) => {
    render(<DayStrip days={[{ ...monday, status }]} />)
    expect(classesOf(tile(monday.label).firstElementChild!)).toContain(edge)
    const written = ['done', 'missed', 'skipped'].filter((word) => screen.queryByText(word))
    expect(written).toEqual(note === null ? [] : [note])
  })

  it('writes the note it is given on a day without a workout', () => {
    render(<DayStrip days={[{ ...rest, note: 'moved' }]} />)
    expect(screen.getByText('moved')).toBeInTheDocument()
  })

  it('draws a rest day as a gap and a free day as a tile', () => {
    render(
      <DayStrip days={[rest, { ...rest, id: 'wed', isFree: true, label: 'Wednesday, Free' }]} />
    )
    expect(classesOf(tile('Tuesday, Rest'))).not.toContain('bg-surface-raised')
    expect(classesOf(tile('Wednesday, Free'))).toContain('bg-surface-raised')
  })

  it('tints the selected day and says so', () => {
    render(<DayStrip days={[{ ...monday, isSelected: true, onPress: () => {} }]} />)
    expect(classesOf(tile(monday.label))).toContain('bg-brand-primary-subtle')
    expect(classesOf(tile(monday.label))).not.toContain('bg-surface-raised')
    expect(tile(monday.label)).toHaveAttribute('aria-pressed', 'true')
  })

  it('has no accessibility violations', async () => {
    const { container } = render(
      <DayStrip days={[{ ...monday, isSelected: true, onPress: () => {} }, rest]} />
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})
