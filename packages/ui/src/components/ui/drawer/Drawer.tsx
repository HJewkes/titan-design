import React, { useId } from 'react'
import { View, Text, Pressable, Modal, ScrollView, type ViewProps } from 'react-native'
import { cn } from '../../../utils/cn'
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion'
import { Surface } from '../surface'

export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom'
export type DrawerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full'

export interface DrawerProps extends ViewProps {
  /** Whether the drawer is open */
  isOpen: boolean
  /** Callback when drawer should close */
  onClose: () => void
  /** Placement of the drawer */
  placement?: DrawerPlacement
  /** Size of the drawer */
  size?: DrawerSize
  /** Whether clicking the backdrop closes the drawer */
  closeOnOverlayClick?: boolean
  /** Whether to show the close button */
  showCloseButton?: boolean
  /** Title for the drawer header */
  title?: string
  /**
   * Pixels kept clear at the bottom edge (`placement="bottom"`): the panel sits on them and the
   * scrim stops above them, so a bar there stays readable. A press there still closes the drawer.
   */
  bottomInset?: number
  /** Called once the drawer is shown (after its fade, or at once under reduced motion): the moment to move focus in. */
  onShow?: () => void
  /** Additional className for the drawer content */
  className?: string
  children?: React.ReactNode
}

const sizeStyles: Record<DrawerPlacement, Record<DrawerSize, string>> = {
  left: {
    sm: 'w-64',
    md: 'w-80',
    lg: 'w-96',
    xl: 'w-[480px]',
    full: 'w-full',
  },
  right: {
    sm: 'w-64',
    md: 'w-80',
    lg: 'w-96',
    xl: 'w-[480px]',
    full: 'w-full',
  },
  top: {
    sm: 'h-32',
    md: 'h-48',
    lg: 'h-64',
    xl: 'h-96',
    full: 'h-full',
  },
  bottom: {
    sm: 'h-32',
    md: 'h-48',
    lg: 'h-64',
    xl: 'h-96',
    full: 'h-full',
  },
}

const placementStyles: Record<DrawerPlacement, string> = {
  left: 'left-0 top-0 bottom-0 h-full',
  right: 'right-0 top-0 bottom-0 h-full',
  top: 'top-0 left-0 right-0 w-full',
  bottom: 'bottom-0 left-0 right-0 w-full',
}

/**
 * The scrim, stopping `bottomInset` short of the bottom edge, plus a clear closer over that inset
 * so a press there still closes the drawer.
 */
function DrawerBackdrop({ onPress, bottomInset }: { onPress: () => void; bottomInset: number }) {
  const closer = { onPress, focusable: false, tabIndex: -1, 'aria-hidden': true } as const
  if (bottomInset <= 0) {
    return <Pressable {...closer} testID="drawer-backdrop" className="absolute inset-0 bg-scrim" />
  }
  return (
    <>
      <Pressable
        {...closer}
        testID="drawer-backdrop"
        className="absolute inset-0 bg-scrim"
        style={{ bottom: bottomInset }}
      />
      <Pressable
        {...closer}
        testID="drawer-inset-backdrop"
        className="absolute bottom-0 left-0 right-0"
        style={{ height: bottomInset }}
      />
    </>
  )
}

/**
 * Drawer component for side panel overlays.
 *
 * @example
 * <Drawer
 *   isOpen={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   title="Settings"
 *   placement="right"
 * >
 *   <DrawerBody>
 *     <Text>Drawer content</Text>
 *   </DrawerBody>
 * </Drawer>
 */
export function Drawer({
  isOpen,
  onClose,
  placement = 'right',
  size = 'md',
  closeOnOverlayClick = true,
  showCloseButton = true,
  title,
  bottomInset = 0,
  onShow,
  className,
  children,
  style,
  accessibilityLabel,
  'aria-label': ariaLabel,
  ...props
}: DrawerProps) {
  const titleId = useId()
  const isMotionReduced = usePrefersReducedMotion()

  if (!isOpen) return null

  const handleOverlayPress = () => {
    if (closeOnOverlayClick) {
      onClose()
    }
  }

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType={isMotionReduced ? 'none' : 'fade'}
      onRequestClose={onClose}
      onShow={onShow}
      aria-label={ariaLabel ?? accessibilityLabel}
      aria-labelledby={title ? titleId : undefined}
    >
      <View className="flex-1">
        <DrawerBackdrop onPress={handleOverlayPress} bottomInset={bottomInset} />

        {/* Drawer Panel — floating: overlay plane + lift, no ring. */}
        <Surface
          elevation={4}
          rounded={false}
          className={cn(
            'absolute',
            placementStyles[placement],
            sizeStyles[placement][size],
            className
          )}
          style={bottomInset > 0 ? [{ bottom: bottomInset }, style] : style}
          {...props}
        >
          {/* Header */}
          {(title || showCloseButton) && (
            <View className="flex-row items-center justify-between px-inset-xl py-inset-lg">
              {!!title && (
                <Text
                  id={titleId}
                  role="heading"
                  className="font-heading text-lg font-semibold text-text-primary"
                >
                  {title}
                </Text>
              )}
              {showCloseButton && (
                <Pressable
                  onPress={onClose}
                  className="p-2 -m-2 rounded-full web:hover:bg-interactive-hover"
                  role="button"
                  accessibilityLabel="Close drawer"
                >
                  <Text className="font-body text-text-secondary text-xl">×</Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Content */}
          <View className="flex-1">{children}</View>
        </Surface>
      </View>
    </Modal>
  )
}

export interface DrawerHeaderProps extends ViewProps {
  /** Additional className */
  className?: string
  children?: React.ReactNode
}

/**
 * Header section for the drawer.
 */
export function DrawerHeader({ className, children, ...props }: DrawerHeaderProps) {
  return (
    <View className={cn('px-inset-xl py-inset-lg', className)} {...props}>
      {children}
    </View>
  )
}

export interface DrawerBodyProps extends ViewProps {
  /** Whether the body should scroll */
  scrollable?: boolean
  /** Additional className */
  className?: string
  children?: React.ReactNode
}

/**
 * Body/content section for the drawer.
 */
export function DrawerBody({ scrollable = true, className, children, ...props }: DrawerBodyProps) {
  if (scrollable) {
    return (
      <ScrollView className={cn('flex-1 px-inset-xl py-inset-lg', className)} {...props}>
        {children}
      </ScrollView>
    )
  }

  return (
    <View className={cn('flex-1 px-inset-xl py-inset-lg', className)} {...props}>
      {children}
    </View>
  )
}

export interface DrawerFooterProps extends ViewProps {
  /** Additional className */
  className?: string
  children?: React.ReactNode
}

/**
 * Footer section for the drawer, typically for action buttons.
 */
export function DrawerFooter({ className, children, ...props }: DrawerFooterProps) {
  return (
    <View
      className={cn('flex-row items-center justify-end gap-3 px-inset-xl py-inset-lg', className)}
      {...props}
    >
      {children}
    </View>
  )
}
