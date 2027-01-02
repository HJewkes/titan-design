import React, { useContext } from 'react'
import { View, Text, Pressable, type ViewProps } from 'react-native'
import { cn } from '../../../utils/cn'
import { useHitTarget, type UseHitTargetResult } from '../../../hooks/useHitTarget'
import { Pill, type PillTone, type PillVariant } from '../pill'
import { ChipGroupContext } from './chipGroupContext'

export type ChipVariant = 'solid' | 'subtle' | 'outline'
export type ChipColor =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'error'
  | 'warning'
  | 'info'
/** `touch` is `lg` at least 44 px high, for a phone at a rack. */
export type ChipSize = 'sm' | 'md' | 'lg' | 'touch'

export interface ChipProps extends ViewProps {
  /** Visual variant */
  variant?: ChipVariant
  /** Semantic tone, as on `Pill`. Wins over `color` when both are set. */
  tone?: PillTone
  /**
   * Legacy colour scheme, mapped onto `tone`.
   * @deprecated Use `tone` — `color` maps onto it and is kept for call-site compatibility.
   */
  color?: ChipColor
  /** Size */
  size?: ChipSize
  /** Left element (icon, avatar) */
  leftElement?: React.ReactNode
  /** Right element (count, icon). Renders before the delete button. */
  rightElement?: React.ReactNode
  /**
   * Pressed state of a toggle chip. Needs `onPress`; leave undefined for a plain chip.
   * Selected paints the `solid` face; unselected never does, so `variant="solid"` falls back to `subtle`.
   */
  isSelected?: boolean
  /** Whether the chip is dismissible */
  onDelete?: () => void
  /** Whether the chip is clickable */
  onPress?: () => void
  /** Whether the chip is disabled */
  isDisabled?: boolean
  /** Additional className */
  className?: string
  children?: React.ReactNode
}

const colorToTone: Record<ChipColor, PillTone> = {
  default: 'neutral',
  primary: 'brand',
  secondary: 'brand-secondary',
  success: 'success',
  error: 'error',
  warning: 'warning',
  info: 'info',
}

/**
 * Chip keeps its squared corners; the padding is the unified squish ramp
 * (AW-142), which Chip already measured at every rung.
 */
const sizeStyles: Record<ChipSize, { container: string; text: string; deleteButton: string }> = {
  sm: {
    container: 'px-squish-x-sm py-squish-y-sm rounded',
    text: 'text-xs',
    deleteButton: 'ml-1 -mr-0.5',
  },
  md: {
    container: 'px-squish-x-md py-squish-y-md rounded-md',
    text: 'text-sm',
    deleteButton: 'ml-1.5 -mr-1',
  },
  lg: {
    container: 'px-squish-x-lg py-squish-y-lg rounded-md',
    text: 'text-base',
    deleteButton: 'ml-2 -mr-1',
  },
  touch: {
    container: 'px-squish-x-lg py-squish-y-lg min-h-control-touch rounded-md',
    text: 'text-base',
    deleteButton: 'ml-2 -mr-1',
  },
}

function DeleteButton({
  onDelete,
  isDisabled,
  className,
  label,
}: {
  onDelete: () => void
  isDisabled: boolean
  className: string
  label: string
}) {
  return (
    <Pressable
      onPress={(e) => {
        e.stopPropagation?.()
        onDelete()
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={isDisabled}
      className={cn(
        className,
        'rounded-full p-0.5 web:hover:bg-hairline-subtle active:bg-hairline-strong'
      )}
    >
      <Text className="text-xs leading-none text-inherit">×</Text>
    </Pressable>
  )
}

/**
 * Chip — a `Pill` preset for tags, labels, and filters.
 *
 * @example
 * <Chip>Default</Chip>
 * <Chip tone="brand" variant="subtle">Brand Subtle</Chip>
 * <Chip onDelete={() => {}}>Dismissible</Chip>
 * <Chip onPress={() => {}}>Clickable</Chip>
 */
export function Chip({
  variant = 'subtle',
  tone,
  color = 'default',
  size = 'md',
  leftElement,
  rightElement,
  isSelected,
  onDelete,
  onPress,
  isDisabled = false,
  className,
  children,
  onLayout,
  ...props
}: ChipProps) {
  const sizes = sizeStyles[size]
  const resolvedTone = tone ?? colorToTone[color]
  const groupLimit = useContext(ChipGroupContext)
  const inGroup = groupLimit !== undefined
  // Every chip face is under 44px, so a chip a group presses carries a hit box (TD-10).
  const hitTarget = useHitTarget({
    enabled: inGroup && Boolean(onPress),
    limit: groupLimit,
    onLayout,
  })

  return (
    <Pill
      variant={chipFace(variant, isSelected)}
      tone={resolvedTone}
      rounded={false}
      onPress={onPress}
      isDisabled={isDisabled}
      leading={<ChipLeading layerProps={hitTarget.layerProps} leftElement={leftElement} />}
      trailing={
        <ChipTrailing
          rightElement={rightElement}
          onDelete={onDelete}
          isDisabled={isDisabled}
          deleteClassName={sizes.deleteButton}
          deleteLabel={removeLabel(children)}
        />
      }
      hitSlop={hitTarget.hitSlop}
      onLayout={hitTarget.onLayout}
      {...selectionProps(Boolean(onPress), isSelected, isDisabled, inGroup)}
      className={cn(
        'self-auto gap-0',
        variant === 'outline' || isSelected !== undefined ? 'border' : 'border-0',
        sizes.container,
        onPress && 'web:cursor-pointer web:hover:opacity-80 active:opacity-70',
        isDisabled && 'cursor-not-allowed',
        // Pill's neutral solid is text-primary, near-black in light; a selected toggle reads grey[700] there.
        isSelected && resolvedTone === 'neutral' && 'bg-interactive-selected-solid',
        className
      )}
      textClassName={cn('font-sans font-medium', sizes.text)}
      {...props}
    >
      {children}
    </Pill>
  )
}

// Solid is the selected cue, so an unselected toggle painting it would show no state change.
function chipFace(variant: ChipVariant, isSelected: boolean | undefined): PillVariant {
  if (isSelected) return 'solid'
  if (isSelected === false && variant === 'solid') return 'subtle'
  return variant
}

// A plain or non-pressable chip gets no aria-pressed: the attribute would announce it as a toggle, or fail axe on a View.
function selectionProps(
  isPressable: boolean,
  isSelected: boolean | undefined,
  isDisabled: boolean,
  inGroup: boolean
) {
  if (!isPressable || isSelected === undefined) return {}
  if (inGroup) return radioProps(isSelected, isDisabled)
  return {
    accessibilityState: { selected: isSelected, disabled: isDisabled },
    'aria-pressed': isSelected,
  }
}

// react-native-web maps neither `checked` nor `aria-current` from accessibilityState, so both go on as aria-*.
function radioProps(isSelected: boolean, isDisabled: boolean) {
  return {
    accessibilityRole: 'radio' as const,
    accessibilityState: { checked: isSelected, disabled: isDisabled },
    'aria-checked': isSelected,
    'aria-current': isSelected ? ('true' as const) : undefined,
  }
}

// The hit layer must be the pressable's first child, so it rides in the leading slot ahead of the element.
function ChipLeading({
  layerProps,
  leftElement,
}: {
  layerProps: UseHitTargetResult['layerProps']
  leftElement: React.ReactNode
}) {
  return (
    <>
      {layerProps && <View {...layerProps} />}
      {leftElement && <View className="mr-1.5">{leftElement}</View>}
    </>
  )
}

// Several dismissible chips side by side need distinct names, so the label joins the chip's text when it has one.
function removeLabel(children: React.ReactNode): string {
  return typeof children === 'string' || typeof children === 'number'
    ? `Remove ${children}`
    : 'Remove'
}

function ChipTrailing({
  rightElement,
  onDelete,
  isDisabled,
  deleteClassName,
  deleteLabel,
}: {
  rightElement: React.ReactNode
  onDelete: (() => void) | undefined
  isDisabled: boolean
  deleteClassName: string
  deleteLabel: string
}) {
  return (
    <>
      {rightElement && <View className="ml-1.5">{rightElement}</View>}
      {onDelete && (
        <DeleteButton
          onDelete={onDelete}
          isDisabled={isDisabled}
          className={deleteClassName}
          label={deleteLabel}
        />
      )}
    </>
  )
}
