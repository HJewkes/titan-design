/**
 * The native half of `svg.tsx`: the same names and the same props, drawn by react-native-svg.
 * Callers write web svg props once; this file maps the few that react-native-svg does not take.
 */
import {
  Children,
  cloneElement,
  isValidElement,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
} from 'react'
import { processColor } from 'react-native'
import * as NativeSvg from 'react-native-svg'
import { resolveColor } from '../../theme/resolve-color'

type NativeProps = Record<string, unknown>

/** `data-testid` is the DOM's name for `testID`. */
function nativeProps(props: object): NativeProps {
  const { 'data-testid': testID, pathLength, ...rest } = props as NativeProps
  return {
    ...rest,
    ...(testID !== undefined && { testID }),
    ...(pathLength !== undefined && WHOLE_STROKE),
  }
}

/**
 * react-native-svg has no `pathLength`, and titan only sets it to draw a line on by dash offset.
 * Without it a dash of 1 is one pixel, so the dash is dropped and the whole line shows.
 */
const WHOLE_STROKE = { strokeDasharray: undefined, strokeDashoffset: undefined }

function nativeElement<T extends keyof JSX.IntrinsicElements>(name: T, component: unknown) {
  const Component = component as ComponentType<NativeProps>
  function NativeElement(props: ComponentProps<T>) {
    return <Component {...nativeProps(props)} />
  }
  NativeElement.displayName = `Native(${name})`
  return NativeElement
}

const HIDDEN = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
}

/**
 * The root. Native text colour is not inherited, so `currentColor` is the primary text colour
 * unless the caller passes `color`. The aria props become their React Native names, which the
 * native svg view reads.
 */
export function Svg({
  'aria-hidden': hidden,
  'aria-label': label,
  role,
  color = resolveColor('text-primary'),
  ...props
}: ComponentProps<'svg'>) {
  const Root = NativeSvg.Svg as unknown as ComponentType<NativeProps>
  return (
    <Root
      {...nativeProps(props)}
      color={color}
      {...(role === 'img' && { accessible: true, accessibilityRole: 'image' })}
      {...(label !== undefined && { accessibilityLabel: label })}
      {...(hidden && HIDDEN)}
    />
  )
}

export const G = nativeElement('g', NativeSvg.G)
export const Path = nativeElement('path', NativeSvg.Path)
export const Circle = nativeElement('circle', NativeSvg.Circle)
export const Ellipse = nativeElement('ellipse', NativeSvg.Ellipse)
export const Rect = nativeElement('rect', NativeSvg.Rect)
export const Line = nativeElement('line', NativeSvg.Line)
export const Polygon = nativeElement('polygon', NativeSvg.Polygon)
export const Mask = nativeElement('mask', NativeSvg.Mask)
export const Defs = nativeElement('defs', NativeSvg.Defs)
export const Stop = nativeElement('stop', NativeSvg.Stop)
export const ClipPath = nativeElement('clipPath', NativeSvg.ClipPath)
export const Pattern = nativeElement('pattern', NativeSvg.Pattern)
export const Filter = nativeElement('filter', NativeSvg.Filter)
export const FeDropShadow = nativeElement('feDropShadow', NativeSvg.FeDropShadow)
export const FeGaussianBlur = nativeElement('feGaussianBlur', NativeSvg.FeGaussianBlur)

const NativeText = nativeElement('text', NativeSvg.Text)

/** react-native-svg centres words on their line by `alignmentBaseline` and ignores `dominantBaseline`. */
export function SvgText({ dominantBaseline, ...props }: ComponentProps<'text'>) {
  const alignment = dominantBaseline && { alignmentBaseline: dominantBaseline }
  return <NativeText {...props} {...(alignment as ComponentProps<'text'>)} />
}

function opacityValue(opacity: string | number = 1): number {
  const value = parseFloat(String(opacity))
  const fraction = String(opacity).trim().endsWith('%') ? value / 100 : value
  return Number.isNaN(fraction) ? 1 : Math.min(1, Math.max(0, fraction))
}

/** The web multiplies a stop's colour alpha by its opacity; react-native-svg drops the alpha. */
function foldStopAlpha(child: ReactNode): ReactNode {
  if (!isValidElement<ComponentProps<'stop'>>(child)) return child
  const { stopColor, stopOpacity } = child.props
  const color = processColor(stopColor)
  if (typeof color !== 'number') return child
  const alpha = (color >>> 24) / 255
  return cloneElement(child, { stopOpacity: opacityValue(stopOpacity) * alpha })
}

const GradientElement = nativeElement('linearGradient', NativeSvg.LinearGradient)

/** Changes the stops here because react-native-svg reads their props without rendering them. */
export function LinearGradient({ children, ...props }: ComponentProps<'linearGradient'>) {
  return <GradientElement {...props}>{Children.map(children, foldStopAlpha)}</GradientElement>
}

export function Title(_props: ComponentProps<'title'>) {
  return null
}
