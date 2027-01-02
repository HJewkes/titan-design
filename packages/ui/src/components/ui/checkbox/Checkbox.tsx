import React, { forwardRef } from 'react'
import { Pressable, View, Text, type PressableProps } from 'react-native'
import { useControllableState } from '../../../hooks/useControllableState'
import { cn } from '../../../utils/cn'
import { CheckMark } from '../../icons'

export type CheckboxSize = 'sm' | 'md' | 'lg'

export interface CheckboxProps extends Omit<PressableProps, 'children'> {
  /** Whether the checkbox is checked */
  isChecked?: boolean
  /** Whether the checkbox is in indeterminate state */
  isIndeterminate?: boolean
  /** Whether the checkbox is disabled */
  isDisabled?: boolean
  /** Whether the checkbox is invalid */
  isInvalid?: boolean
  /** Checkbox size */
  size?: CheckboxSize
  /** Label text */
  label?: string
  /** Helper text */
  helperText?: string
  /** Value for forms */
  value?: string
  /** Callback when checked state changes */
  onCheckedChange?: (checked: boolean) => void
  /** Initial checked state when `isChecked` is not provided */
  defaultIsChecked?: boolean
  /** Additional className */
  className?: string
}

const sizeStyles: Record<
  CheckboxSize,
  { box: string; icon: string; iconPx: number; label: string }
> = {
  sm: { box: 'w-4 h-4', icon: 'w-2.5 h-2.5', iconPx: 10, label: 'text-sm' },
  md: { box: 'w-5 h-5', icon: 'w-3 h-3', iconPx: 12, label: 'text-base' },
  lg: { box: 'w-6 h-6', icon: 'w-3.5 h-3.5', iconPx: 14, label: 'text-lg' },
}

/**
 * Checkbox component for boolean inputs.
 *
 * @example
 * <Checkbox
 *   isChecked={checked}
 *   onCheckedChange={setChecked}
 *   label="Accept terms and conditions"
 * />
 */
export const Checkbox = forwardRef<View, CheckboxProps>(function Checkbox(
  {
    isChecked: isCheckedProp,
    defaultIsChecked = false,
    isIndeterminate = false,
    isDisabled = false,
    isInvalid = false,
    size = 'md',
    label,
    helperText,
    value,
    onCheckedChange,
    className,
    ...props
  },
  ref
) {
  const styles = sizeStyles[size]
  const [isChecked, setIsChecked] = useControllableState({
    value: isCheckedProp,
    defaultValue: defaultIsChecked,
    onChange: onCheckedChange,
  })

  const handlePress = () => {
    if (!isDisabled) {
      setIsChecked(!isChecked)
    }
  }

  return (
    <Pressable
      ref={ref}
      disabled={isDisabled}
      onPress={handlePress}
      accessibilityRole="checkbox"
      accessibilityState={{ disabled: isDisabled }}
      aria-checked={isIndeterminate ? 'mixed' : isChecked}
      accessibilityLabel={label}
      className={cn('flex-row items-start gap-2', isDisabled && 'opacity-50', className)}
      {...props}
    >
      <View
        className={cn(
          'items-center justify-center rounded border-2 transition-colors',
          styles.box,
          isChecked || isIndeterminate
            ? 'bg-brand-primary border-brand-primary'
            : 'bg-transparent border-border-input',
          isInvalid && 'border-status-error',
          !isDisabled && 'web:hover:border-brand-primary'
        )}
      >
        {!!isChecked && !isIndeterminate && (
          <View
            className={cn(
              'bg-on-brand-primary rounded-sm items-center justify-center text-text-brand',
              styles.icon
            )}
          >
            <CheckMark size={styles.iconPx} strokeWidth={3} />
          </View>
        )}
        {!!isIndeterminate && <View className={cn('bg-on-brand-primary h-0.5 w-2/3 rounded')} />}
      </View>

      {!!(label || helperText) && (
        <View className="flex-1">
          {!!label && (
            <Text className={cn('font-heading text-text-primary font-medium', styles.label)}>
              {label}
            </Text>
          )}
          {!!helperText && (
            <Text className="font-body text-xs text-text-secondary mt-0.5">{helperText}</Text>
          )}
        </View>
      )}
    </Pressable>
  )
})

export interface CheckboxGroupProps {
  children: React.ReactNode
  /** Label for the group */
  label?: string
  /** Orientation of checkboxes */
  orientation?: 'horizontal' | 'vertical'
  /** Additional className */
  className?: string
}

/**
 * Container for grouping related checkboxes.
 */
export function CheckboxGroup({
  children,
  label,
  orientation = 'vertical',
  className,
}: CheckboxGroupProps) {
  return (
    <View className={cn('gap-1', className)}>
      {!!label && (
        <Text className="font-heading text-sm font-medium text-text-primary mb-2">{label}</Text>
      )}
      <View className={cn(orientation === 'vertical' ? 'flex-col gap-2' : 'flex-row gap-4')}>
        {children}
      </View>
    </View>
  )
}
