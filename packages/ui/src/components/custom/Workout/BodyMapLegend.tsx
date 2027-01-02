// Font mapping: font-heading=Space Grotesk, font-body=Nunito Sans (UI), font-sans=Inter (body)
import { Pressable, Text, View } from 'react-native'
import { resolveColor } from '../../../theme/resolve-color'
import { getSemanticColors } from '../../../theme/tokens/semantic'
import { inlineFont } from '../../../theme/inline-font'
import { useSurfaceMode } from '../../ui/surface/SurfaceContext'
import {
  VOLUME_STATUS_LABELS,
  getHeatmapColor,
  volumeStatusDotStyle,
  type MuscleGroup,
  type VolumeStatus,
} from './muscleTaxonomy'

export interface LegendEntry {
  key: string
  name: string
  status: VolumeStatus
  intensity: number
  sets: number
  /** Detailed group reported to onMusclePress. */
  muscle: MuscleGroup
}

interface BodyMapLegendProps {
  entries: LegendEntry[]
  highlightedMuscle?: MuscleGroup | null
  onMusclePress?: (muscleGroup: MuscleGroup) => void
  ramp: number
}

/** One button per muscle under the {@link BodyMap} figure. */
export function BodyMapLegend({
  entries,
  highlightedMuscle,
  onMusclePress,
  ramp,
}: BodyMapLegendProps) {
  if (entries.length === 0) return null
  return (
    <View
      className="flex-row flex-wrap"
      style={{ marginTop: 10 * ramp, gap: 6 * ramp, justifyContent: 'center' }}
      testID="body-map-legend"
    >
      {entries.map((entry) => (
        <MuscleButton
          key={entry.key}
          entry={entry}
          highlighted={highlightedMuscle === entry.muscle}
          onMusclePress={onMusclePress}
          ramp={ramp}
        />
      ))}
    </View>
  )
}

interface MuscleButtonProps {
  entry: LegendEntry
  highlighted: boolean
  onMusclePress?: (muscleGroup: MuscleGroup) => void
  ramp: number
}

function MuscleButton({ entry, highlighted, onMusclePress, ramp }: MuscleButtonProps) {
  const mode = useSurfaceMode()
  const dot = volumeStatusDotStyle(entry.status, getHeatmapColor(entry.status, mode), 1.5 * ramp)
  const brandPrimary = getSemanticColors(mode)['brand-primary']
  const label = `${entry.name}, ${VOLUME_STATUS_LABELS[entry.status]}, ${entry.sets} sets this week`
  return (
    <Pressable
      onPress={() => onMusclePress?.(entry.muscle)}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-pressed={highlighted}
      className="bg-surface-raised"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5 * ramp,
        paddingHorizontal: 8 * ramp,
        paddingVertical: 3 * ramp,
        borderRadius: 9999,
        borderWidth: 1,
        borderColor: highlighted ? brandPrimary : resolveColor('hairline-default'),
      }}
      testID={`body-map-muscle-${entry.key}`}
    >
      <View
        style={{ width: 7 * ramp, height: 7 * ramp, borderRadius: 9999, ...dot }}
        accessibilityElementsHidden
        testID={`body-map-muscle-dot-${entry.key}`}
      />
      <Text
        className="text-text-primary"
        style={{
          fontSize: 11 * ramp,
          fontFamily: inlineFont('sans'),
          fontWeight: '500',
        }}
        accessibilityElementsHidden
      >
        {entry.name}
      </Text>
    </Pressable>
  )
}
