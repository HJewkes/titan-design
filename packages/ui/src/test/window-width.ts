import { act } from '@testing-library/react'

/**
 * Sets the window width react-native-web reports (it reads `documentElement.clientWidth`,
 * which jsdom leaves at 0) and fires the resize it listens for. `null` restores jsdom's 0.
 */
export function setWindowWidth(width: number | null) {
  const root = document.documentElement
  if (width === null) Reflect.deleteProperty(root, 'clientWidth')
  else Object.defineProperty(root, 'clientWidth', { configurable: true, value: width })
  act(() => {
    window.dispatchEvent(new Event('resize'))
  })
}
