import React, { createContext, useContext } from 'react'
import {
  View,
  Text,
  Pressable,
  ScrollView,
  type ViewProps,
  type PressableProps,
  type GestureResponderEvent,
} from 'react-native'
import { cn } from '../../../utils/cn'
import { Divider } from '../../ui/divider'

interface SidebarContextType {
  isCollapsed: boolean
  activeItem?: string
  onItemSelect?: (id: string) => void
}

const SidebarContext = createContext<SidebarContextType>({
  isCollapsed: false,
})

export interface SidebarProps extends ViewProps {
  /** Whether sidebar is collapsed (icon-only mode) */
  isCollapsed?: boolean
  /** Currently active item ID */
  activeItem?: string
  /** Callback when an item is selected */
  onItemSelect?: (id: string) => void
  /** Width when expanded */
  width?: number
  /** Width when collapsed */
  collapsedWidth?: number
  /** Additional className */
  className?: string
  children?: React.ReactNode
}

/**
 * Sidebar navigation component.
 *
 * @example
 * <Sidebar activeItem={activeNav} onItemSelect={setActiveNav}>
 *   <SidebarHeader>
 *     <Logo />
 *   </SidebarHeader>
 *   <SidebarContent>
 *     <SidebarSection title="Main">
 *       <SidebarItem id="home" icon={HomeIcon} label="Home" />
 *       <SidebarItem id="dashboard" icon={DashboardIcon} label="Dashboard" />
 *     </SidebarSection>
 *   </SidebarContent>
 *   <SidebarFooter>
 *     <SidebarItem id="settings" icon={SettingsIcon} label="Settings" />
 *   </SidebarFooter>
 * </Sidebar>
 */
export function Sidebar({
  isCollapsed = false,
  activeItem,
  onItemSelect,
  width = 256,
  collapsedWidth = 64,
  className,
  children,
  ...props
}: SidebarProps) {
  const currentWidth = isCollapsed ? collapsedWidth : width

  return (
    <SidebarContext.Provider value={{ isCollapsed, activeItem, onItemSelect }}>
      <View
        role="navigation"
        style={{ width: currentWidth }}
        className={cn(
          'h-full flex-col bg-surface-base border-r border-hairline web:transition-all web:duration-200',
          className
        )}
        {...props}
      >
        {children}
      </View>
    </SidebarContext.Provider>
  )
}

export interface SidebarHeaderProps {
  children?: React.ReactNode
  className?: string
}

/**
 * Header section of sidebar (typically contains logo).
 */
export function SidebarHeader({ children, className }: SidebarHeaderProps) {
  return (
    <>
      <View className={cn('px-4 py-4', className)}>{children}</View>
      <Divider className="bg-hairline-subtle" />
    </>
  )
}

export interface SidebarContentProps {
  children?: React.ReactNode
  className?: string
}

/**
 * Scrollable content area of sidebar.
 */
export function SidebarContent({ children, className }: SidebarContentProps) {
  return (
    <ScrollView className={cn('flex-1', className)} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  )
}

export interface SidebarFooterProps {
  children?: React.ReactNode
  className?: string
}

/**
 * Footer section of sidebar.
 */
export function SidebarFooter({ children, className }: SidebarFooterProps) {
  return (
    <>
      <Divider className="bg-hairline-subtle" />
      <View className={cn('px-2 py-4', className)}>{children}</View>
    </>
  )
}

export interface SidebarSectionProps {
  /** Section title */
  title?: string
  children?: React.ReactNode
  className?: string
}

/**
 * Section grouping for sidebar items.
 */
export function SidebarSection({ title, children, className }: SidebarSectionProps) {
  const { isCollapsed } = useContext(SidebarContext)

  return (
    <View role="group" aria-label={title} className={cn('px-2 py-2', className)}>
      {title && !isCollapsed && (
        <Text className="font-body px-3 py-2 text-xs font-semibold uppercase tracking-wider text-text-tertiary">
          {title}
        </Text>
      )}
      <View className="gap-0.5">{children}</View>
    </View>
  )
}

export interface SidebarItemProps extends Omit<PressableProps, 'children'> {
  /** Unique identifier for the item */
  id: string
  /** Icon component */
  icon?: React.ComponentType<{ size?: number; className?: string }>
  /** Label text */
  label: string
  /** Badge content (e.g., notification count) */
  badge?: React.ReactNode
  /** Whether this item has nested items */
  hasChildren?: boolean
  /** Whether nested items are expanded */
  isExpanded?: boolean
  /** Additional className */
  className?: string
}

function SidebarItemBadge({ badge, isActive }: { badge: React.ReactNode; isActive: boolean }) {
  // A zero count is not worth a badge; `badge && …` would print a bare 0.
  if (!badge || badge === '0') return null
  const isText = typeof badge === 'string' || typeof badge === 'number'

  return (
    <View className="ml-auto">
      {isText ? (
        <Text
          className={cn(
            'font-sans text-base',
            isActive ? 'text-brand-primary' : 'text-text-secondary'
          )}
        >
          {badge}
        </Text>
      ) : (
        badge
      )}
    </View>
  )
}

/**
 * Individual navigation item in sidebar.
 */
export function SidebarItem({
  id,
  icon: Icon,
  label,
  badge,
  hasChildren,
  isExpanded,
  className,
  onPress,
  ...props
}: SidebarItemProps) {
  const { isCollapsed, activeItem, onItemSelect } = useContext(SidebarContext)
  const isActive = activeItem === id

  const handlePress = (e: GestureResponderEvent) => {
    onItemSelect?.(id)
    onPress?.(e)
  }

  return (
    <Pressable
      accessibilityRole="button"
      // Native reads accessibilityState but not aria-current; web is the reverse.
      accessibilityState={{ selected: isActive }}
      aria-current={isActive ? 'page' : undefined}
      aria-expanded={hasChildren ? !!isExpanded : undefined}
      accessibilityLabel={label}
      onPress={handlePress}
      className={cn(
        'flex-row items-center gap-3 px-3 py-2.5 rounded-md web:transition-colors',
        isActive
          ? 'bg-brand-primary-subtle text-brand-primary'
          : 'text-text-secondary web:hover:bg-interactive-hover active:bg-interactive-active',
        isCollapsed && 'justify-center px-2',
        className
      )}
      {...props}
    >
      {Icon && (
        <Icon size={20} className={cn(isActive ? 'text-brand-primary' : 'text-text-secondary')} />
      )}
      {!isCollapsed && (
        <>
          <Text
            numberOfLines={1}
            className={cn(
              'font-body flex-1 text-sm font-medium',
              isActive ? 'text-brand-primary' : 'text-text-primary'
            )}
          >
            {label}
          </Text>
          <SidebarItemBadge badge={badge} isActive={isActive} />
          {hasChildren && (
            <Text aria-hidden className="font-body text-text-tertiary ml-1">
              {isExpanded ? '▼' : '▶'}
            </Text>
          )}
        </>
      )}
    </Pressable>
  )
}

export interface SidebarDividerProps {
  className?: string
}

/**
 * Divider between sidebar sections.
 */
export function SidebarDivider({ className }: SidebarDividerProps) {
  return <Divider className={cn('w-auto mx-4 my-2 bg-hairline-subtle', className)} />
}
