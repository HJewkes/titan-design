// Button's looks: each variant, colour and size as classes and colour tokens.
import { resolveColor, type ColorToken } from '../../../theme/resolve-color'
import type { ThemeMode } from '../../../theme/tokens/semantic'

export type ButtonVariant = 'solid' | 'subtle' | 'outline' | 'ghost' | 'link'
/** `touch` (44 px) and `xl` (52 px) are for a phone at a rack: a larger, bolder label. */
export type ButtonSize = 'sm' | 'md' | 'lg' | 'touch' | 'xl'
export type ButtonColor =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'error'
  | 'warning'
  | 'info'
  | 'neutral'

// The tone recipe (decision 0003): a solid label reads the fill's `on-*` token; every
// text emphasis (outline, ghost, link) reads `text-{tone}`, never the base tone, which
// is the mark the outline border draws. The same token names the className and the
// inline colour, so the two paths cannot drift apart (TD-415).
export const solidLabelToken: Record<ButtonColor, ColorToken> = {
  primary: 'on-brand-primary',
  secondary: 'on-brand-secondary',
  success: 'on-status-success',
  error: 'on-status-error',
  warning: 'on-status-warning',
  info: 'on-status-info',
  neutral: 'text-inverse',
}

const subtleLabelToken: Record<ButtonColor, ColorToken> = {
  primary: 'on-brand-primary-subtle',
  secondary: 'on-brand-secondary-subtle',
  success: 'on-status-success-subtle',
  error: 'on-status-error-subtle',
  warning: 'on-status-warning-subtle',
  info: 'on-status-info-subtle',
  neutral: 'text-primary',
}

const textLabelToken: Record<ButtonColor, ColorToken> = {
  primary: 'text-brand',
  secondary: 'text-brand-secondary',
  success: 'text-success',
  error: 'text-error',
  warning: 'text-warning',
  info: 'text-info',
  neutral: 'text-secondary',
}

const markToken: Record<ButtonColor, ColorToken> = {
  primary: 'brand-primary',
  secondary: 'brand-secondary',
  success: 'status-success',
  error: 'status-error',
  warning: 'status-warning',
  info: 'status-info',
  neutral: 'hairline-strong',
}

export function labelToken(variant: ButtonVariant, color: ButtonColor): ColorToken {
  if (variant === 'solid') return solidLabelToken[color]
  return variant === 'subtle' ? subtleLabelToken[color] : textLabelToken[color]
}

/**
 * Inline colours for raw RN, where the Tailwind text classes are dropped. On web
 * `resolveColor` gives the CSS variable, so the label follows the `.light` class the
 * way the className does; on native it gives the hex of the nearest Surface's mode.
 */
export function inlineStyle(variant: ButtonVariant, color: ButtonColor, mode: ThemeMode) {
  const style: Record<string, string> = { color: resolveColor(labelToken(variant, color), mode) }
  if (variant === 'outline') style.borderColor = resolveColor(markToken[color], mode)
  return style
}

export const variantStyles: Record<ButtonVariant, Record<ButtonColor, string>> = {
  // Fill from `*-solid`, not the base tone: `brand-secondary` and `status-error` are
  // dark steps, too dark for any label to read on (AW-141).
  solid: {
    // Hover and active step down the ramp from the rest fill (decision 0003); the
    // light `brand-primary-dark` equals the rest fill, so it is no hover at all.
    primary:
      'bg-brand-primary-solid active:bg-brand-primary-active web:hover:bg-brand-primary-hover',
    secondary:
      'bg-brand-secondary-solid active:bg-brand-secondary-dark web:hover:bg-brand-secondary-dark',
    success: 'bg-status-success-solid active:opacity-90 web:hover:opacity-90',
    error: 'bg-status-error-solid active:opacity-90 web:hover:opacity-90',
    warning: 'bg-status-warning-solid active:opacity-90 web:hover:opacity-90',
    info: 'bg-status-info-solid active:opacity-90 web:hover:opacity-90',
    neutral: 'bg-text-primary active:opacity-90 web:hover:opacity-90',
  },
  // A tinted face with no border of its own, and for neutral the raised plane with an edge.
  subtle: {
    primary:
      'border border-transparent bg-brand-primary-subtle active:opacity-90 web:hover:opacity-90',
    secondary:
      'border border-transparent bg-brand-secondary-subtle active:opacity-90 web:hover:opacity-90',
    success:
      'border border-transparent bg-status-success-subtle active:opacity-90 web:hover:opacity-90',
    error:
      'border border-transparent bg-status-error-subtle active:opacity-90 web:hover:opacity-90',
    warning:
      'border border-transparent bg-status-warning-subtle active:opacity-90 web:hover:opacity-90',
    info: 'border border-transparent bg-status-info-subtle active:opacity-90 web:hover:opacity-90',
    neutral:
      'border border-hairline-strong bg-surface-raised active:opacity-90 web:hover:opacity-90',
  },
  outline: {
    primary:
      'border-2 border-brand-primary bg-transparent active:bg-brand-primary-subtle web:hover:bg-brand-primary-subtle',
    secondary:
      'border-2 border-brand-secondary bg-transparent active:bg-brand-secondary-subtle web:hover:bg-brand-secondary-subtle',
    success:
      'border-2 border-status-success bg-transparent active:bg-status-success-subtle web:hover:bg-status-success-subtle',
    error:
      'border-2 border-status-error bg-transparent active:bg-status-error-subtle web:hover:bg-status-error-subtle',
    warning:
      'border-2 border-status-warning bg-transparent active:bg-status-warning-subtle web:hover:bg-status-warning-subtle',
    info: 'border-2 border-status-info bg-transparent active:bg-status-info-subtle web:hover:bg-status-info-subtle',
    neutral:
      'border-2 border-hairline-strong bg-transparent active:bg-hairline-subtle web:hover:bg-hairline-subtle',
  },
  ghost: {
    primary: 'bg-transparent active:bg-brand-primary-subtle web:hover:bg-brand-primary-subtle',
    secondary:
      'bg-transparent active:bg-brand-secondary-subtle web:hover:bg-brand-secondary-subtle',
    success: 'bg-transparent active:bg-status-success-subtle web:hover:bg-status-success-subtle',
    error: 'bg-transparent active:bg-status-error-subtle web:hover:bg-status-error-subtle',
    warning: 'bg-transparent active:bg-status-warning-subtle web:hover:bg-status-warning-subtle',
    info: 'bg-transparent active:bg-status-info-subtle web:hover:bg-status-info-subtle',
    neutral: 'bg-transparent active:bg-hairline-subtle web:hover:bg-hairline-subtle',
  },
  link: {
    primary: 'bg-transparent',
    secondary: 'bg-transparent',
    success: 'bg-transparent',
    error: 'bg-transparent',
    warning: 'bg-transparent',
    info: 'bg-transparent',
    neutral: 'bg-transparent',
  },
}

/**
 * The press: the fill steps down (above) and the face shrinks by one percent, over the
 * 100 ms base transition. Scale, not opacity: an opacity press would fade the label off
 * its contrast pair, and the status solids already spend `opacity-90` on hover. Reduced
 * motion keeps the colour step alone; a link or a disabled button does not move (TD-1012).
 */
export function pressStyles(variant: ButtonVariant, disabled: boolean, reducedMotion: boolean) {
  if (variant === 'link' || disabled || reducedMotion) return undefined
  return 'active:scale-[0.99]'
}

export function textStyles(variant: ButtonVariant, color: ButtonColor): string {
  const label = `text-${labelToken(variant, color)}`
  return variant === 'link' ? `${label} web:hover:underline` : label
}

// Pixel-identical to the px-4/py-1.5/min-h-[32px] triples these replaced — the
// control tokens were measured off this component (AW-142). `sm` sits at 32px,
// below the 44pt hit-target floor, so it carries a hit box instead (TD-10).
export const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-control-x-sm py-control-y-sm min-h-control-sm',
  md: 'px-control-x-md py-control-y-md min-h-control-md',
  lg: 'px-control-x-lg py-control-y-lg min-h-control-lg',
  touch: 'px-control-x-sm py-control-y-md min-h-control-touch rounded-lg',
  xl: 'px-control-x-sm py-control-y-md min-h-control-xl rounded-lg',
}

// Icon button sizes (square aspect ratio)
export const iconButtonSizeStyles: Record<ButtonSize, string> = {
  sm: 'w-8 h-8 p-0',
  md: 'w-10 h-10 p-0',
  lg: 'w-12 h-12 p-0',
  touch: 'w-control-touch h-control-touch p-0 rounded-lg',
  xl: 'w-control-xl h-control-xl p-0 rounded-lg',
}

// Faces under the 44pt floor: 32px carries a hit box, faces unchanged (TD-10, owner decision A4).
export const needsHitTarget: Record<ButtonSize, boolean> = {
  sm: true,
  md: false,
  lg: false,
  touch: false,
  xl: false,
}

export const textSizeStyles: Record<ButtonSize, string> = {
  sm: 'text-sm',
  md: 'text-sm',
  lg: 'text-base',
  touch: '',
  xl: '',
}

// eslint-disable-next-line titan/no-raw-caps -- the phone app's approved label size, between two steps of the scale (VW-1302)
const gymLabel = 'font-heading font-bold text-center text-[17px]'

/** What `ButtonText` adds at each size; the three first sizes keep the label they had. */
export const labelStyles: Record<ButtonSize, string> = {
  sm: '',
  md: '',
  lg: '',
  touch: gymLabel,
  xl: gymLabel,
}
