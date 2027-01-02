import { fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { NumberStepper, type NumberStepperProps } from './NumberStepper'

const less = () => screen.getByRole('button', { name: 'Load, less' })
const more = () => screen.getByRole('button', { name: 'Load, more' })

function show(props: Partial<NumberStepperProps> = {}) {
  const onValueChange = vi.fn()
  const view = render(
    <NumberStepper label="Load" value={135} onValueChange={onValueChange} {...props} />
  )
  return { ...view, onValueChange }
}

describe('NumberStepper', () => {
  it('shows the label, the number and its unit', () => {
    show({ unit: 'lb' })
    expect(screen.getByText('Load')).toBeInTheDocument()
    expect(screen.getByText('135')).toBeInTheDocument()
    expect(screen.getByText('lb')).toBeInTheDocument()
  })

  it('asks for the number one step away on each press', () => {
    const { onValueChange } = show({ step: 5 })
    fireEvent.click(less())
    fireEvent.click(more())
    expect(onValueChange.mock.calls).toEqual([[130], [140]])
  })

  it('keeps a step of a tenth free of binary rounding', () => {
    const { onValueChange } = show({ value: 0.2, step: 0.1 })
    fireEvent.click(more())
    expect(onValueChange).toHaveBeenCalledWith(0.3)
  })

  it('reaches the lowest number and stops there', () => {
    const { rerender } = show({ value: 10, step: 5, min: 5 })
    expect(less()).toBeEnabled()
    rerender(<NumberStepper label="Load" value={5} step={5} min={5} onValueChange={() => {}} />)
    expect(less()).toBeDisabled()
    expect(more()).toBeEnabled()
  })

  it('stops at zero unless told otherwise', () => {
    show({ value: 0 })
    expect(less()).toBeDisabled()
  })

  it('stops at the highest number', () => {
    show({ value: 5, max: 5 })
    expect(more()).toBeDisabled()
    expect(less()).toBeEnabled()
  })

  it('disables both buttons when disabled', () => {
    const { onValueChange } = show({ isDisabled: true })
    fireEvent.click(less())
    fireEvent.click(more())
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('has no accessibility violations', async () => {
    const { container } = show({ unit: 'lb', size: 'sm' })
    expect(await axe(container)).toHaveNoViolations()
  })
})
