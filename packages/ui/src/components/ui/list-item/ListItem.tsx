import React from 'react'
import { View, Text, Pressable, type ViewProps, type PressableProps } from 'react-native'
import { resolveColor } from '../../../theme/resolve-color'
import { cn } from '../../../utils/cn'
import { ChevronRightIcon } from '../../icons'
import { useSurfaceMode } from '../surface'

// --- ListItem (container) ---

/** `inset` has its own padding; `flush` lines up with the text above it. */
export type ListItemVariant = 'inset' | 'flush'

export interface ListItemProps extends PressableProps {
  /** `flush` lines the row up with the text above it, for rows inside a card. */
  variant?: ListItemVariant
  /** The row that is open beside the list. Leave it undefined in a list that has none. */
  isSelected?: boolean
  /** A chevron at the end: the row opens something. */
  hasChevron?: boolean
  /** A hairline under the row. Leave it off the last one. */
  hasDivider?: boolean
  className?: string
  children: React.ReactNode
}

const variantStyles: Record<ListItemVariant, string> = {
  inset: 'py-inset-md px-inset-lg min-h-[48px]',
  flush: 'gap-2.5 py-2.5 min-h-control-touch',
}

export function ListItem({
  variant = 'inset',
  isSelected,
  hasChevron = false,
  hasDivider = false,
  className,
  children,
  onPress,
  ...props
}: ListItemProps) {
  const row = cn(
    'flex-row items-center',
    variantStyles[variant],
    hasDivider && 'border-b border-hairline',
    isSelected && 'rounded-md bg-brand-primary-subtle',
    isSelected && variant === 'flush' && 'px-2.5',
    className
  )
  const content = (
    <>
      {children}
      {hasChevron && <RowChevron />}
    </>
  )
  if (onPress) {
    return (
      <Pressable
        className={row}
        onPress={onPress}
        accessibilityRole="button"
        {...selectionProps(isSelected)}
        {...props}
      >
        {content}
      </Pressable>
    )
  }

  return (
    <View className={row} {...(props as ViewProps)}>
      {content}
    </View>
  )
}

function selectionProps(isSelected: boolean | undefined) {
  if (isSelected === undefined) return {}
  return { accessibilityState: { selected: isSelected }, 'aria-pressed': isSelected }
}

function RowChevron() {
  return <ChevronRightIcon size={18} color={resolveColor('text-tertiary', useSurfaceMode())} />
}

// --- ListItemIcon (leading slot) ---

export interface ListItemIconProps extends ViewProps {
  icon: React.ComponentType<{ size?: number; className?: string }>
  className?: string
}

export function ListItemIcon({ icon: Icon, className, ...props }: ListItemIconProps) {
  return (
    <View className={cn('mr-3 items-center justify-center', className)} {...props}>
      <Icon size={20} className="text-text-secondary" />
    </View>
  )
}

// --- ListItemContent (title + subtitle) ---

export interface ListItemContentProps extends ViewProps {
  title?: string
  subtitle?: string
  className?: string
  /** Drawn under the title, or in its place. */
  children?: React.ReactNode
}

export function ListItemContent({
  title,
  subtitle,
  className,
  children,
  ...props
}: ListItemContentProps) {
  return (
    <View className={cn('flex-1 justify-center gap-stack-sm', className)} {...props}>
      {title !== undefined && (
        <Text className="text-sm font-medium text-text-primary">{title}</Text>
      )}
      {!!subtitle && <Text className="text-xs text-text-secondary">{subtitle}</Text>}
      {children}
    </View>
  )
}

// --- ListItemTrailing (right-side slot) ---

export interface ListItemTrailingProps extends ViewProps {
  className?: string
  children: React.ReactNode
}

export function ListItemTrailing({ className, children, ...props }: ListItemTrailingProps) {
  return (
    <View className={cn('ml-3 items-center justify-center', className)} {...props}>
      {children}
    </View>
  )
}

// --- ListItemDivider ---

export interface ListItemDividerProps extends ViewProps {
  inset?: boolean
  className?: string
}

export function ListItemDivider({ inset = true, className, ...props }: ListItemDividerProps) {
  return <View className={cn('h-px bg-hairline', inset ? 'ml-14' : '', className)} {...props} />
}
