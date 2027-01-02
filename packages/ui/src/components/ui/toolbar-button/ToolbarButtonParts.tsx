import React, { useId } from 'react'
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native'
import { cn } from '../../../utils/cn'
import { Surface } from '../surface'

interface ToolbarIconProps {
  size?: number
  width?: number
  height?: number
  color?: string
  style?: { color?: string; width?: number; height?: number }
}

export function ToolbarButtonIcon({ icon, color }: { icon: React.ReactNode; color: string }) {
  return (
    <View className="w-5 h-5 items-center justify-center">
      {React.isValidElement(icon)
        ? React.cloneElement(icon as React.ReactElement<ToolbarIconProps>, {
            size: 20,
            width: 20,
            height: 20,
            color,
            style: {
              color,
              width: 20,
              height: 20,
            },
          })
        : icon}
    </View>
  )
}

export function ToolbarButtonMenu({
  onClose,
  children,
}: {
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <>
      {/* Backdrop */}
      <Pressable
        onPress={onClose}
        focusable={false}
        tabIndex={-1}
        aria-hidden
        style={StyleSheet.absoluteFill}
        className="z-overlay"
      />
      {/* Menu Content — floating: overlay plane + lift, no ring. */}
      <Surface
        elevation={4}
        rounded={false}
        className={cn(
          'absolute z-popover top-full left-0 mt-1',
          'rounded-lg min-w-[150px] overflow-hidden'
        )}
      >
        {children}
      </Surface>
    </>
  )
}

/** react-native-web drops accessibilityHint, so web needs a described-by node (TD-1073). */
export function useTooltipDescriptionId(tooltip: string | undefined): string | undefined {
  const id = useId()
  return Platform.OS === 'web' && tooltip ? id : undefined
}

export function ToolbarButtonDescription({ id, text }: { id?: string; text?: string }) {
  if (!id) return null
  return (
    <Text nativeID={id} className="font-body hidden">
      {text}
    </Text>
  )
}
