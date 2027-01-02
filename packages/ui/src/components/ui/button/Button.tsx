import React, { createContext, forwardRef, useContext, useMemo } from 'react'
import {
  Platform,
  Pressable,
  Text,
  View,
  ActivityIndicator,
  type PressableProps,
} from 'react-native'
import { cn } from '../../../utils/cn'
import { useHitTarget } from '../../../hooks/useHitTarget'
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion'
import { getSemanticColors } from '../../../theme/tokens/semantic'
import { resolveColor } from '../../../theme/resolve-color'
import { useSurfaceMode } from '../surface'
import {
  iconButtonSizeStyles,
  inlineStyle,
  labelStyles,
  labelToken,
  needsHitTarget,
  pressStyles,
  sizeStyles,
  solidLabelToken,
  textSizeStyles,
  textStyles,
  variantStyles,
  type ButtonColor,
  type ButtonSize,
  type ButtonVariant,
} from './buttonStyles'

export type { ButtonColor, ButtonSize, ButtonVariant } from './buttonStyles'

export interface ButtonProps extends Omit<PressableProps, 'children'> {
  /** Visual style variant */
  variant?: ButtonVariant
  /** Size of the button */
  size?: ButtonSize
  /** Color scheme */
  color?: ButtonColor
  /** Whether this is an icon-only button (square aspect ratio) */
  isIconButton?: boolean
  /** Whether the button is disabled */
  isDisabled?: boolean
  /** Whether the button is in a loading state */
  isLoading?: boolean
  /** Loading text to display */
  loadingText?: string
  /** Whether the button should take full width */
  fullWidth?: boolean
  /** Additional className for styling */
  className?: string
  /** Button content */
  children?: React.ReactNode
}

// The button's aria-busy announces loading; the indicator's own unnamed progressbar is hidden.
const hiddenFromAT = {
  'aria-hidden': true,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const

// A label cannot inherit on native, so the button hands it its size and colour.
const ButtonLabelContext = createContext<{ size: ButtonSize; color?: string }>({ size: 'md' })

function LoadingIndicator({ variant, color }: { variant: ButtonVariant; color: ButtonColor }) {
  const mode = useSurfaceMode()
  return (
    <ActivityIndicator
      size="small"
      // A literal hex for the mode, the path Spinner takes for ActivityIndicator (VW-316).
      color={variant === 'solid' ? getSemanticColors(mode)[solidLabelToken[color]] : undefined}
      className="mr-2"
      {...hiddenFromAT}
    />
  )
}

/**
 * Button component following compound component pattern.
 *
 * @example
 * <Button variant="solid" color="primary">
 *   <ButtonText>Click me</ButtonText>
 * </Button>
 *
 * // Or with icon
 * <Button variant="outline" color="secondary">
 *   <ButtonIcon as={PlusIcon} />
 *   <ButtonText>Add item</ButtonText>
 * </Button>
 */
export const Button = forwardRef<View, ButtonProps>(function Button(
  {
    variant = 'solid',
    size = 'md',
    color = 'primary',
    isIconButton = false,
    isDisabled = false,
    isLoading = false,
    loadingText,
    fullWidth = false,
    className,
    children,
    onLayout,
    ...props
  },
  ref
) {
  const disabled = isDisabled || isLoading
  const hitTarget = useHitTarget({ enabled: needsHitTarget[size], onLayout })
  const mode = useSurfaceMode()
  const reducedMotion = usePrefersReducedMotion()
  const labelColor = resolveColor(labelToken(variant, color), mode)
  const label = useMemo(() => ({ size, color: labelColor }), [size, labelColor])

  return (
    <Pressable
      ref={ref}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      aria-busy={isLoading || undefined}
      className={cn(
        // Base styles
        'flex-row items-center justify-center rounded-md transition-all duration-100',
        // Variant + color styles
        variantStyles[variant][color],
        pressStyles(variant, disabled, reducedMotion),
        // Label colour lives on the container: ButtonText renders `text-inherit`, so a
        // colour set only on the inner Text never reaches the common `<ButtonText>`
        // child path — which is why solid labels stayed browser-default white (AW-141).
        textStyles(variant, color),
        // Size styles (icon button vs regular)
        isIconButton ? iconButtonSizeStyles[size] : sizeStyles[size],
        // Full width
        fullWidth && 'w-full',
        // Disabled styles - more refined
        disabled && 'opacity-40 cursor-not-allowed',
        // Link variant has no padding
        variant === 'link' && 'px-0 py-0 min-h-0',
        className
      )}
      style={inlineStyle(variant, color, mode)}
      hitSlop={hitTarget.hitSlop}
      onLayout={hitTarget.onLayout}
      {...props}
    >
      {hitTarget.layerProps && <View {...hitTarget.layerProps} />}
      {isLoading && <LoadingIndicator variant={variant} color={color} />}
      {isLoading && loadingText ? (
        <Text
          className={cn(
            'font-semibold',
            textSizeStyles[size],
            labelStyles[size],
            textStyles(variant, color)
          )}
          style={{ color: labelColor }}
        >
          {loadingText}
        </Text>
      ) : (
        <ButtonLabelContext.Provider value={label}>{children}</ButtonLabelContext.Provider>
      )}
    </Pressable>
  )
})

export interface ButtonTextProps {
  children: React.ReactNode
  className?: string
}

/**
 * Text component for Button. Use inside Button for consistent styling.
 */
export function ButtonText({ children, className }: ButtonTextProps) {
  const { size, color } = useContext(ButtonLabelContext)
  return (
    <Text
      className={cn('font-semibold text-inherit', labelStyles[size], className)}
      style={Platform.OS === 'web' ? undefined : { color }}
    >
      {children}
    </Text>
  )
}

export interface ButtonIconProps {
  /** Icon component to render */
  as: React.ComponentType<{ size?: number; color?: string; className?: string }>
  /** Icon size */
  size?: number
  /** Additional className */
  className?: string
}

/**
 * Icon component for Button. Use inside Button for icons.
 */
export function ButtonIcon({ as: Icon, size = 16, className }: ButtonIconProps) {
  return <Icon size={size} className={cn('text-inherit', className)} />
}

export interface ButtonSpinnerProps {
  className?: string
}

/**
 * Spinner component for Button loading state.
 */
export function ButtonSpinner({ className }: ButtonSpinnerProps) {
  return (
    <ActivityIndicator size="small" className={cn('text-inherit', className)} {...hiddenFromAT} />
  )
}
