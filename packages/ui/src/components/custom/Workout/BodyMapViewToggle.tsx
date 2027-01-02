// Font mapping: font-heading=Space Grotesk, font-body=Nunito Sans (UI), font-sans=Inter (body)
import { Pressable, Text, View } from 'react-native'
import { resolveColor } from '../../../theme/resolve-color'
import { getSemanticColors } from '../../../theme/tokens/semantic'
import { inlineFont } from '../../../theme/inline-font'
import { alpha } from '../../../utils/colors'
import { useSurfaceMode } from '../../ui/surface/SurfaceContext'

interface ViewToggleProps {
  view: 'front' | 'back'
  onViewChange?: (view: 'front' | 'back') => void
  ramp: number
}

/** The Front/Back buttons above a `BodyMap` figure. */
export function BodyMapViewToggle({ view, onViewChange, ramp }: ViewToggleProps) {
  const brandPrimary = getSemanticColors(useSurfaceMode())['brand-primary']
  return (
    <View
      className="flex-row self-center"
      style={{ gap: 4 * ramp, marginBottom: 8 * ramp }}
      testID="body-map-view-toggle"
    >
      {(['front', 'back'] as const).map((side) => {
        const active = view === side
        return (
          <Pressable
            key={side}
            onPress={() => onViewChange?.(side)}
            accessibilityRole="button"
            accessibilityLabel={`Show ${side} view`}
            aria-pressed={active}
            disabled={!onViewChange}
            style={{
              paddingHorizontal: 12 * ramp,
              paddingVertical: 4 * ramp,
              borderRadius: 9999,
              backgroundColor: active ? alpha(brandPrimary, 0.16) : 'transparent',
              borderWidth: 1,
              borderColor: active ? brandPrimary : resolveColor('hairline-strong'),
            }}
            testID={`body-map-toggle-${side}`}
          >
            <Text
              style={{
                fontSize: 12 * ramp,
                fontFamily: inlineFont('sans'),
                fontWeight: active ? '700' : '500',
                color: active ? brandPrimary : resolveColor('text-secondary'),
                textTransform: 'capitalize',
              }}
            >
              {side}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
