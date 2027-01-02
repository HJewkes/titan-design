import React, { createContext, useContext } from 'react'
import { View, Text, Pressable, type ViewProps } from 'react-native'
import { cn } from '../../../utils/cn'
import { useControllableState } from '../../../hooks/useControllableState'
import { Divider } from '../divider'
import { Surface } from '../surface'
import { TriggerSurface } from '../trigger'
import { Typography } from '../typography'

interface MenuContextType {
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  closeMenu: () => void
}

const MenuContext = createContext<MenuContextType>({
  isOpen: false,
  setIsOpen: () => {},
  closeMenu: () => {},
})

export interface MenuProps extends ViewProps {
  /** Controlled open state */
  isOpen?: boolean
  /** Initial open state when uncontrolled */
  defaultIsOpen?: boolean
  /** Callback when open state changes */
  onOpenChange?: (isOpen: boolean) => void
  /** Additional className */
  className?: string
  children?: React.ReactNode
}

/**
 * Menu component for dropdown menus.
 *
 * @example
 * <Menu>
 *   <MenuTrigger>
 *     <Button><ButtonText>Options</ButtonText></Button>
 *   </MenuTrigger>
 *   <MenuList>
 *     <MenuItem onPress={() => {}}>Edit</MenuItem>
 *     <MenuItem onPress={() => {}}>Delete</MenuItem>
 *     <MenuDivider />
 *     <MenuItem onPress={() => {}} isDestructive>Remove</MenuItem>
 *   </MenuList>
 * </Menu>
 */
export function Menu({
  isOpen: controlledIsOpen,
  defaultIsOpen = false,
  onOpenChange,
  className,
  children,
  ...props
}: MenuProps) {
  const [isOpen, setIsOpen] = useControllableState({
    value: controlledIsOpen,
    defaultValue: defaultIsOpen,
    onChange: onOpenChange,
  })

  const closeMenu = () => setIsOpen(false)

  return (
    <MenuContext.Provider value={{ isOpen, setIsOpen, closeMenu }}>
      <View className={cn('relative', className)} {...props}>
        {children}
      </View>
    </MenuContext.Provider>
  )
}

export interface MenuTriggerProps {
  children: React.ReactNode
  className?: string
}

/**
 * Trigger element for the menu.
 */
export function MenuTrigger({ children, className }: MenuTriggerProps) {
  const { isOpen, setIsOpen } = useContext(MenuContext)

  return (
    <TriggerSurface
      handlers={{ onPress: () => setIsOpen(!isOpen) }}
      accessibilityRole="button"
      accessibilityState={{ expanded: isOpen }}
      className={className}
    >
      {children}
    </TriggerSurface>
  )
}

export interface MenuListProps {
  children?: React.ReactNode
  className?: string
}

/**
 * Container for menu items.
 */
export function MenuList({ children, className }: MenuListProps) {
  const { isOpen, setIsOpen } = useContext(MenuContext)

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <Pressable
        onPress={() => setIsOpen(false)}
        focusable={false}
        tabIndex={-1}
        aria-hidden
        className="fixed inset-0 z-overlay"
        style={{ position: 'absolute' }}
      />
      {/* Menu — floating: overlay plane + lift, no ring. */}
      <Surface
        elevation={4}
        rounded={false}
        className={cn(
          'absolute z-popover top-full left-0 mt-1 min-w-[160px]',
          'rounded-lg py-inset-xs overflow-hidden',
          className
        )}
        accessibilityRole="menu"
      >
        {children}
      </Surface>
    </>
  )
}

export interface MenuItemProps {
  /** Press handler */
  onPress?: () => void
  /** Whether the item is disabled */
  isDisabled?: boolean
  /** Whether the item is destructive (shows in red) */
  isDestructive?: boolean
  /** Icon element */
  icon?: React.ReactNode
  /** Additional className */
  className?: string
  children?: React.ReactNode
}

/**
 * Individual menu item.
 */
export function MenuItem({
  onPress,
  isDisabled = false,
  isDestructive = false,
  icon,
  className,
  children,
}: MenuItemProps) {
  const { closeMenu } = useContext(MenuContext)

  const handlePress = () => {
    if (isDisabled) return
    onPress?.()
    closeMenu()
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="menuitem"
      accessibilityState={{ disabled: isDisabled }}
      className={cn(
        'flex-row items-center px-inset-lg py-inset-sm',
        'web:hover:bg-interactive-hover active:bg-interactive-active',
        isDisabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      {icon && <View className="mr-3">{icon}</View>}
      <Text
        className={cn('font-body text-sm', isDestructive ? 'text-text-error' : 'text-text-primary')}
      >
        {children}
      </Text>
    </Pressable>
  )
}

export interface MenuDividerProps {
  className?: string
}

/**
 * Divider between menu items.
 */
export function MenuDivider({ className }: MenuDividerProps) {
  return <Divider className={cn('my-1', className)} />
}

export interface MenuGroupProps {
  /** Group label */
  label?: string
  children?: React.ReactNode
  className?: string
}

/**
 * Group of menu items with optional label.
 */
export function MenuGroup({ label, children, className }: MenuGroupProps) {
  return (
    <View className={className}>
      {label && (
        <Typography variant="overline" color="secondary" className="px-inset-lg py-inset-sm">
          {label}
        </Typography>
      )}
      {children}
    </View>
  )
}
