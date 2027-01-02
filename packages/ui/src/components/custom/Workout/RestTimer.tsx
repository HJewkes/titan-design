// Font mapping: font-heading=Space Grotesk, font-body=Nunito Sans (UI), font-sans=Inter (body)
import { View, Text, Pressable } from 'react-native'
import { getSemanticColors } from '../../../theme/tokens/semantic'
import { inlineFont } from '../../../theme/inline-font'
import { useSurfaceMode } from '../../ui/surface'
import { alpha } from '../../../utils/colors'
import { useTimer } from '../../../hooks/useTimer'
import { CircularTimer } from '../CircularTimer/CircularTimer'
import { RestTimerBar } from './RestTimerBar'

/** Default `ring` diameter (px) — the across-the-room wall rest treatment. */
const RING_DEFAULT_SIZE = 180

export interface RestTimerProps {
  totalSeconds: number
  elapsedMs: number
  onSkip: () => void
  onAddTime: () => void
  nextSetInfo?: string
  visible: boolean
  /** Passive/poll-only mode: hides the Skip and +30s controls, keeps the countdown, progress bar, and next-set line. */
  displayOnly?: boolean
  /**
   * `bar` (default) — the compact linear card (REST label + mm:ss + progress bar +
   * controls), the mobile bottom-bar treatment. `ring` — the across-the-room wall
   * treatment: a draining countdown ring (composes {@link CircularProgress}) with a
   * big remaining-seconds numeral, the next-set line, and the same controls.
   */
  variant?: 'bar' | 'ring'
  /** `ring` diameter in px. Default 180. */
  size?: number
}

/** The +30s / Skip control row — shared by both variants (hidden in `displayOnly`). */
function RestActions({ onAddTime, onSkip }: { onAddTime: () => void; onSkip: () => void }) {
  const sem = getSemanticColors(useSurfaceMode())
  return (
    <View className="flex-row gap-inline-md">
      <Pressable
        onPress={onAddTime}
        className="py-control-y-md px-control-x-md"
        style={{
          backgroundColor: alpha(sem['hairline-subtle'], 0.06),
          borderRadius: 8,
        }}
        accessibilityRole="button"
        accessibilityLabel="Add 30 seconds"
        testID="rest-timer-add-time"
      >
        <Text
          className="text-text-secondary"
          style={{ fontSize: 11, fontFamily: inlineFont('sans'), fontWeight: '600' }}
        >
          +30s
        </Text>
      </Pressable>
      <Pressable
        onPress={onSkip}
        className="py-control-y-md px-control-x-md"
        style={{
          // The Pill brand pair: brand-primary ink on its own tint fails AA on light planes.
          backgroundColor: sem['brand-primary-subtle'],
          borderRadius: 8,
        }}
        accessibilityRole="button"
        accessibilityLabel="Skip rest"
        testID="rest-timer-skip"
      >
        <Text
          style={{
            fontSize: 11,
            fontFamily: inlineFont('sans'),
            fontWeight: '600',
            color: sem['on-brand-primary-subtle'],
          }}
        >
          Skip
        </Text>
      </Pressable>
    </View>
  )
}

interface RestTimerRingProps {
  totalSeconds: number
  elapsedMs: number
  remainingSec: number
  done: boolean
  size: number
  nextSetInfo?: string
  displayOnly: boolean
  onSkip: () => void
  onAddTime: () => void
}

/**
 * The `ring` render: the wall rest treatment. Composes the generic {@link CircularTimer}
 * (which owns the arc + mm:ss readout + the fill-green "GO" done state), passing the
 * shared {@link RestActions} as its controls, and adds the rest-specific next-set footer
 * caption below. Rest-domain chrome only — the timer mechanics live in `CircularTimer`.
 */
function RestTimerRing({
  totalSeconds,
  elapsedMs,
  remainingSec,
  done,
  size,
  nextSetInfo,
  displayOnly,
  onSkip,
  onAddTime,
}: RestTimerRingProps) {
  const a11yLabel = done
    ? 'Rest complete, next set ready'
    : `Rest timer, ${Math.max(0, remainingSec)} seconds remaining`
  return (
    <View className="items-center gap-stack-lg" testID="rest-timer">
      <CircularTimer
        durationMs={totalSeconds * 1000}
        elapsedMs={elapsedMs}
        mode="down"
        size={size}
        doneLabel="GO"
        doneColor="success"
        accessibilityLabel={a11yLabel}
        controls={!displayOnly ? <RestActions onAddTime={onAddTime} onSkip={onSkip} /> : undefined}
        testID="rest-timer-ring"
      />
      {nextSetInfo != null && (
        <Text
          className="text-text-secondary"
          style={{ fontSize: 13, fontFamily: inlineFont('sans') }}
          testID="rest-timer-next-set"
        >
          {nextSetInfo}
        </Text>
      )}
    </View>
  )
}

export function RestTimer({
  totalSeconds,
  elapsedMs,
  onSkip,
  onAddTime,
  nextSetInfo,
  visible,
  displayOnly = false,
  variant = 'bar',
  size = RING_DEFAULT_SIZE,
}: RestTimerProps) {
  // useTimer owns the countdown math (remaining/progress/mm:ss); a zero-duration
  // timer is complete, which keeps the width out of the 0/0 === NaN case.
  const {
    remainingMs,
    progress,
    label: timeDisplay,
    done,
  } = useTimer({
    mode: 'down',
    durationMs: totalSeconds * 1000,
    elapsedMs,
  })
  const remainingSec = Math.ceil(remainingMs / 1000)
  const progressPct = progress * 100

  if (!visible) return null

  if (variant === 'ring') {
    return (
      <RestTimerRing
        totalSeconds={totalSeconds}
        elapsedMs={elapsedMs}
        remainingSec={remainingSec}
        done={done}
        size={size}
        nextSetInfo={nextSetInfo}
        displayOnly={displayOnly}
        onSkip={onSkip}
        onAddTime={onAddTime}
      />
    )
  }

  // Actions row — hidden in display-only (poll-only) mode
  const actions = !displayOnly ? <RestActions onAddTime={onAddTime} onSkip={onSkip} /> : undefined
  return (
    <RestTimerBar
      timeDisplay={timeDisplay}
      remainingSec={remainingSec}
      progressPct={progressPct}
      nextSetInfo={nextSetInfo}
      actions={actions}
    />
  )
}
