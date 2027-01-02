// The week as a native bundle mounts it: a day to open is a button, any other day is text.
import { render } from '@testing-library/react'
import { DayStrip } from '../../components/custom/Workout/DayStrip'
import { hostProps, webElements } from './react-native-stub'

beforeEach(() => hostProps.clear())

it('draws with native elements, and says which day is selected', () => {
  const onPress = vi.fn()
  const { container } = render(
    <DayStrip
      days={[
        { id: '1', day: 'Mon', name: 'Upper', status: 'done', label: 'Monday', onPress },
        { id: '2', day: 'Tue', name: 'Rest', label: 'Tuesday' },
      ].map((day) => ({ ...day, isSelected: day.id === '1' }) as never)}
    />
  )
  expect(webElements(container)).toEqual([])
  const named = (name: string) =>
    (hostProps.get('RCTView') ?? []).find((props) => props.accessibilityLabel === name)
  expect(named('Monday')).toMatchObject({
    accessibilityRole: 'button',
    accessibilityState: { selected: true },
  })
  expect(named('Tuesday')?.accessibilityRole).toBe('text')
  ;(named('Monday')?.onPress as () => void)()
  expect(onPress).toHaveBeenCalledTimes(1)
})
