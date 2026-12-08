// A frame that paints its own theme, so a light card can sit beside a dark one on any page.
// The pattern of lab/decisions/FoundationsKit's ModeFrame: the mode's semantic map as local
// custom properties, `.light` on a light frame, and a Surface so charts resolve the same mode.
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Surface } from '../../components/ui/surface'
import { getSemanticColors, type ThemeMode } from '../../theme/tokens/semantic'
import { cn } from '../../utils/cn'

function modeVars(mode: ThemeMode): object {
  const colors = getSemanticColors(mode) as Record<string, string>
  return Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--color-${k}`, v]))
}

const MODE_VARS: Record<ThemeMode, object> = { dark: modeVars('dark'), light: modeVars('light') }

export function ThemeFrame({
  mode,
  className,
  testID,
  children,
}: {
  mode: ThemeMode
  className?: string
  testID?: string
  children: ReactNode
}) {
  return (
    <View className={mode} style={MODE_VARS[mode]} testID={testID}>
      <Surface theme={mode} level="base" className={cn('p-gutter-sm', className)}>
        {children}
      </Surface>
    </View>
  )
}
