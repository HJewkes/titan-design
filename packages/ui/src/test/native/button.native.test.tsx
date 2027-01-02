// Button as a native bundle mounts it. A label there inherits nothing from the face around it.
import { render } from '@testing-library/react'
import { Button, ButtonText } from '../../components/ui/button'
import { getSemanticColors } from '../../theme/tokens/semantic'
import { hostProps, propsOf, webElements } from './react-native-stub'

beforeEach(() => hostProps.clear())

describe('Button on native', () => {
  it.each([
    ['solid', 'primary', 'on-brand-primary'],
    ['subtle', 'neutral', 'text-primary'],
    ['ghost', 'neutral', 'text-secondary'],
  ] as const)('gives the label of %s %s its own colour', (variant, color, token) => {
    const { container } = render(
      <Button variant={variant} color={color} size="touch">
        <ButtonText>Move it</ButtonText>
      </Button>
    )
    expect(webElements(container)).toEqual([])
    expect(propsOf('RCTText').style).toMatchObject({ color: getSemanticColors('dark')[token] })
    expect(propsOf('RCTText').className).toContain('text-[17px]')
  })
})
