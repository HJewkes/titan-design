// The stepper as a native bundle mounts it: two named buttons that move the number.
import { render } from '@testing-library/react'
import { NumberStepper } from '../../components/ui/number-stepper'
import { hostProps, webElements } from './react-native-stub'

beforeEach(() => hostProps.clear())

it('draws with native elements, and its buttons move the number', () => {
  const onValueChange = vi.fn()
  const { container } = render(
    <NumberStepper label="Reps" value={8} min={8} onValueChange={onValueChange} />
  )
  expect(webElements(container)).toEqual([])
  const named = (name: string) =>
    (hostProps.get('RCTView') ?? []).find((props) => props.accessibilityLabel === name)
  expect(named('Reps, less')?.accessibilityState).toEqual({ disabled: true })
  ;(named('Reps, more')?.onPress as () => void)()
  expect(onValueChange).toHaveBeenCalledWith(9)
})
