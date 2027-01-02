import { type ReactNode } from 'react'
import { View, Text, type ViewProps } from 'react-native'
import { cn } from '../../../utils/cn'
import { useTimer, formatDuration, type TimerMode } from '../../../hooks/useTimer'
import { TimerIcon } from '../../icons'
import { Typography } from '../../ui/typography'
import { useOnSurfaceColor, useSurfaceMode } from '../../ui/surface'
import { getSemanticColors } from '../../../theme/tokens/semantic'

const GLYPH_SIZE = 12

export interface TimerReadoutProps extends ViewProps {
  /** 'up' counts elapsed upward; 'down' counts remaining toward 0. Default 'up'. */
  mode?: TimerMode
  /** Controlled elapsed time in ms. When set, the value is derived from it and never self-ticks. */
  elapsedMs?: number
  /** Total duration in ms — required for 'down' mode and for the ` / total` suffix. */
  durationMs?: number
  /** Live cue: the current value goes green while true. */
  running?: boolean
  /** Enable the internal 1s interval (ignored when `elapsedMs` is controlled). */
  autoTick?: boolean
  /** When `durationMs` is set, append ` / mm:ss`. */
  showTotal?: boolean
  /** Leading glyph: an icon, or a character set in the readout's own type. Defaults to `TimerIcon`. */
  glyph?: ReactNode
}

/**
 * Atom · TimerReadout — a small textual timer (stopwatch icon + mono, right-justified) built on
 * [useTimer]. Matches the TopBar clock treatment: only the live/current value goes
 * green (status-live-muted) while `running`; the ` / total` suffix stays dim tertiary.
 */
export function TimerReadout({
  mode = 'up',
  elapsedMs,
  durationMs,
  running = false,
  autoTick = false,
  showTotal = false,
  glyph,
  className,
  ...rest
}: TimerReadoutProps) {
  const { label } = useTimer({ mode, durationMs, elapsedMs, running, autoTick })
  const secondary = useOnSurfaceColor('secondary')
  const tertiary = useOnSurfaceColor('tertiary')
  // status-live-muted — the SideNav "Live" cue; the elapsed value goes green while ticking.
  const liveGreen = getSemanticColors(useSurfaceMode())['status-live-muted']

  const currentColor = running ? liveGreen : secondary
  const total = showTotal && durationMs != null ? formatDuration(durationMs) : null

  return (
    <View
      accessibilityRole="timer"
      accessibilityLabel={total != null ? `${label} of ${total}` : label}
      className={cn('flex-row items-baseline justify-end', className)}
      {...rest}
    >
      {typeof glyph !== 'string' && (
        // Centred by itself, so the row's baseline stays the text's.
        <View testID="timer-readout-glyph" style={{ alignSelf: 'center', marginRight: 3 }}>
          {glyph ?? <TimerIcon size={GLYPH_SIZE} color={currentColor} />}
        </View>
      )}
      <Typography variant="mono" style={{ fontSize: 11, textAlign: 'right' }}>
        {typeof glyph === 'string' && (
          <Text testID="timer-readout-glyph" style={{ color: currentColor, marginRight: 3 }}>
            {glyph}
          </Text>
        )}
        <Text testID="timer-readout-current" style={{ color: currentColor }}>
          {label}
        </Text>
        {total != null ? (
          <Text testID="timer-readout-total" style={{ color: tertiary }}>{` / ${total}`}</Text>
        ) : null}
      </Typography>
    </View>
  )
}
