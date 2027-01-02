// A stand-in for react-native in the `native` vitest project: each primitive is a host element
// named as on iOS. react-native itself is Flow source that vitest cannot parse. It records the
// props each host received, because the DOM these tests mount into cannot show them.
import { forwardRef, useImperativeHandle, type ComponentType, type ReactNode } from 'react'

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

/** Elements under `root` that only a browser can mount. */
export function webElements(root: HTMLElement): string[] {
  return [...root.querySelectorAll('*')]
    .map((node) => node.localName)
    .filter((name) => !/^(rct|rnsvg)/.test(name))
}

const allProps = () => [...hostProps.values()].flat()

/** Ids the drawing points at, by fill, clip or filter. */
export function referencedIds(): string[] {
  const refs = allProps().flatMap(({ fill, clipPath, filter }) => [
    (fill as { brushRef?: string } | null | undefined)?.brushRef,
    clipPath as string | undefined,
    filter as string | undefined,
  ])
  return [...new Set(refs.filter((ref) => ref !== undefined))].sort()
}

/** Ids the drawing defines. */
export function definedIds(): string[] {
  const names = ['LinearGradient', 'ClipPath', 'Pattern', 'Filter'].flatMap(
    (element) => hostProps.get(`RNSVG${element}`) ?? []
  )
  return [...new Set(names.map(({ name }) => name as string))].sort()
}

/** The size of the app's window, and where every host element says it is in it. */
export const windowSize = { width: 390, height: 844 }
export const windowRect = { x: 100, y: 300, width: 80, height: 40 }
const measureInWindow = (done: (...rect: number[]) => void) =>
  done(windowRect.x, windowRect.y, windowRect.width, windowRect.height)

export const useWindowDimensions = () => ({ ...windowSize })

export function host(name: string) {
  // Lowercase, or react-dom warns that the element is a miscased component.
  const Tag = name.toLowerCase() as unknown as ComponentType<{
    children?: ReactNode
    'data-testid'?: string
  }>
  return forwardRef<unknown, object>(function Host(input, ref) {
    useImperativeHandle(ref, () => ({ measureInWindow }))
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
export const Modal = host('RCTModalHostView')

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
/** As react-native: one number with alpha in the top byte, or undefined for a colour a phone cannot paint. */
export function processColor(color: unknown): number | undefined {
  const text = String(color)
  const hex = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(text)
  if (hex) return parseInt((hex[2] ?? 'ff') + hex[1], 16)
  const rgb = /^rgba?\(([\d.]+), ?([\d.]+), ?([\d.]+)(?:, ?([\d.]+))?\)$/.exec(text)
  if (!rgb) return undefined
  const [r, g, b, a = 1] = rgb.slice(1).map((part) => (part === undefined ? undefined : +part))
  return [Math.round(a * 255), r, g, b].reduce<number>((sum, part) => sum * 256 + (part ?? 0), 0)
}

/** Default export of `react-native/Libraries/Utilities/codegenNativeComponent`. */
export default host
