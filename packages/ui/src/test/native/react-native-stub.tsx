// A stand-in for react-native in the `native` vitest project: each primitive is a host element
// named as on iOS. react-native itself is Flow source that vitest cannot parse. It records the
// props each host received, because the DOM these tests mount into cannot show them.
import { forwardRef, type ComponentType, type ReactNode } from 'react'

interface HostProps {
  children?: ReactNode
  testID?: string
  [prop: string]: unknown
}

/** Props each host element received, in render order, under its element name and its testID. */
export const hostProps = new Map<string, HostProps[]>()

function record(key: string, props: HostProps) {
  hostProps.set(key, [...(hostProps.get(key) ?? []), props])
}

/** The props last given to a host element, by testID or element name. */
export function propsOf(key: string): HostProps {
  const props = hostProps.get(key)?.slice(-1)[0]
  if (!props) throw new Error(`No native element rendered as "${key}"`)
  return props
}

export function host(name: string) {
  // Lowercase, or react-dom warns that the element is a miscased component.
  const Tag = name.toLowerCase() as unknown as ComponentType<{
    children?: ReactNode
    'data-testid'?: string
  }>
  return forwardRef<unknown, object>(function Host(input, _ref) {
    const { children, ...props } = input as HostProps
    const { testID } = props
    record(name, props)
    if (testID) record(testID, props)
    return <Tag data-testid={testID}>{children}</Tag>
  })
}

export const View = host('RCTView')
export const Text = host('RCTText')
export const Pressable = host('RCTView')
export const ScrollView = host('RCTScrollView')
export const Image = host('RCTImageView')

export const Platform = {
  OS: 'ios',
  select: <T,>(options: { ios?: T; native?: T; default?: T }) =>
    options.ios ?? options.native ?? options.default,
}

export const StyleSheet = {
  create: <T,>(styles: T) => styles,
  flatten: (style: unknown) =>
    Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : style,
}

export const AccessibilityInfo = {
  isReduceMotionEnabled: () => Promise.resolve(false),
  addEventListener: () => ({ remove: () => {} }),
}

/** react-native-svg reads these at import time. */
export const PanResponder = { create: () => ({ panHandlers: {} }) }
export const Touchable = { Mixin: { touchableGetInitialState: () => ({}) } }
export const TurboModuleRegistry = { getEnforcing: () => ({}) }
export const PixelRatio = { get: () => 2 }
export const findNodeHandle = () => null
/** Passes a colour through, so a test reads the string the component asked for. */
export const processColor = (color: unknown) => ({ color })

/** Default export of `react-native/Libraries/Utilities/codegenNativeComponent`. */
export default host
