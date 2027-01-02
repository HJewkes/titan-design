// A tip as a native bundle mounts it: a tap opens it over the screen, and any next tap closes it.
import { act, render, screen } from '@testing-library/react'
import { Text } from 'react-native'
import { TipTrigger } from '../../components/ui/tooltip'
import { hostProps, propsOf, webElements, windowSize } from './react-native-stub'

const tip = () => (
  <TipTrigger label="Goal status: behind" content={<Text>Under the band</Text>} testID="tip">
    <Text>Behind</Text>
  </TipTrigger>
)
const call = (element: string, name: string, event?: object) =>
  act(() => (propsOf(element)[name] as (e?: object) => void)(event))
const isOpen = () => screen.queryByText('Under the band') !== null

beforeEach(() => {
  hostProps.clear()
  windowSize.width = 390
})

describe('TipTrigger on native', () => {
  it('opens on a tap, with native elements only, and says so', () => {
    const { container } = render(tip())
    expect(isOpen()).toBe(false)
    expect(propsOf('tip').accessibilityState).toEqual({ expanded: false })
    call('tip', 'onPress')
    expect(isOpen()).toBe(true)
    expect(propsOf('tip').accessibilityState).toEqual({ expanded: true })
    expect(webElements(container)).toEqual([])
  })

  it.each([
    ['a tap anywhere, the trigger included', 'tip-backdrop', 'onPress'],
    ['the back button', 'RCTModalHostView', 'onRequestClose'],
  ])('closes on %s, and opens again', (_name, element, handler) => {
    render(tip())
    call('tip', 'onPress')
    call(element, handler)
    expect(isOpen()).toBe(false)
    call('tip', 'onPress')
    expect(isOpen()).toBe(true)
  })

  it('covers the screen with the backdrop and lets a tap on the card through to it', () => {
    render(tip())
    call('tip', 'onPress')
    expect(propsOf('tip-backdrop').className).toBe('absolute inset-0')
    expect(propsOf('tip-card').pointerEvents).toBe('none')
  })

  it('shows the card once it is measured, above the trigger', () => {
    render(tip())
    call('tip', 'onPress')
    expect(propsOf('tip-card').style).toMatchObject({ opacity: 0 })
    call('tip-card', 'onLayout', { nativeEvent: { layout: { width: 120, height: 50 } } })
    expect(propsOf('tip-card').style).toMatchObject({ opacity: 1, left: 80, top: 242 })
  })

  it('closes when the screen turns, since the trigger has moved', () => {
    const { rerender } = render(tip())
    call('tip', 'onPress')
    windowSize.width = 844
    rerender(tip())
    expect(isOpen()).toBe(false)
  })
})
