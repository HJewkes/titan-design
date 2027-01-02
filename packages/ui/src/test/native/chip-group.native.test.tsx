// A choice as a native bundle mounts it: one radio per chip, and a press reports its value.
import { render } from '@testing-library/react'
import { ChipGroup } from '../../components/ui/chip-group'
import { hostProps, webElements } from './react-native-stub'

beforeEach(() => hostProps.clear())

it('draws with native elements, says which is chosen, and reports a press', () => {
  const onValueChange = vi.fn()
  const items = [3, 4].map((value) => ({ value, label: `${value} days` }))
  const { container } = render(
    <ChipGroup label="Days a week" items={items} value={3} size="touch" {...{ onValueChange }} />
  )
  expect(webElements(container)).toEqual([])
  const named = (name: string) =>
    (hostProps.get('RCTView') ?? []).find((props) => props.accessibilityLabel === name)
  expect(named('3 days')?.accessibilityState).toMatchObject({ checked: true })
  expect(named('4 days')?.accessibilityState).toMatchObject({ checked: false })
  ;(named('4 days')?.onPress as () => void)()
  expect(onValueChange).toHaveBeenCalledWith(4)
})
