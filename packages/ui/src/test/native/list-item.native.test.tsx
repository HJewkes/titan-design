// A row as a native bundle mounts it: a button that says whether it is the open one.
import { render } from '@testing-library/react'
import { ListItem, ListItemContent } from '../../components/ui/list-item'
import { getSemanticColors } from '../../theme/tokens/semantic'
import { hostProps, propsOf, webElements } from './react-native-stub'

beforeEach(() => hostProps.clear())

it('draws with native elements, its chevron in a colour of its own', () => {
  const { container } = render(
    <ListItem variant="flush" hasChevron isSelected testID="row" onPress={() => {}}>
      <ListItemContent title="Bench press" />
    </ListItem>
  )
  expect(webElements(container)).toEqual([])
  expect(propsOf('row')).toMatchObject({
    accessibilityRole: 'button',
    accessibilityState: { selected: true },
  })
  const ink = getSemanticColors('dark')['text-tertiary']
  expect(JSON.stringify([...hostProps.values()])).toContain(ink)
})
