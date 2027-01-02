// Font mapping: font-heading=Space Grotesk, font-body=Nunito Sans (UI), font-sans=Inter (body)
import { View, Text, type ViewProps, type ViewStyle } from 'react-native'
import { Card } from '../../ui/card'
import { StatusDot } from './StatusDot'
import { useOnSurfaceColor, useSurfaceMode } from '../../ui/surface'
import { surfaceGradient } from '../../../theme/gradients'
import { getSemanticColors, type ThemeMode } from '../../../theme/tokens/semantic'
import { primitiveColors } from '../../../theme/tokens/primitives'
import {
  MESO_ACCENT_GRADIENT_DARK,
  MESO_ACCENT_GRADIENT_LIGHT,
} from '../../../theme/extracted-colors-dataviz'
import { liftStyle } from '../../../theme/lift'
import { inlineFont } from '../../../theme/inline-font'
import { alpha } from '../../../utils/colors'
import { CoachingCallout, NextTargetCallout } from './MesoStatusCard.parts'

const BRAND_PRIMARY_DARK = MESO_ACCENT_GRADIENT_DARK
const BRAND_PRIMARY_LIGHT = MESO_ACCENT_GRADIENT_LIGHT

export type MesoStatusBadgeVariant = 'success' | 'warning' | 'error' | 'info'

/** The brand primary plus the success, warning, error and info status hues in the given theme. */
function statusColors(mode: ThemeMode) {
  const t = getSemanticColors(mode)
  return {
    primary: t['brand-primary'],
    success: t['status-success'],
    warning: t['status-warning'],
    error: t['status-error'],
    info: t['status-info'],
  }
}

/** Gradient stops for the 3px top accent: dark -> primary -> light (matches MesoCard). */
function accentStops(mode: ThemeMode): string[] {
  return [BRAND_PRIMARY_DARK, statusColors(mode).primary, BRAND_PRIMARY_LIGHT]
}

function statusVariants(
  mode: ThemeMode
): Record<MesoStatusBadgeVariant, { bg: string; border: string; text: string }> {
  const { success, warning, error, info } = statusColors(mode)
  return {
    success: { bg: alpha(success, 0.15), border: alpha(success, 0.3), text: success },
    warning: { bg: alpha(warning, 0.15), border: alpha(warning, 0.3), text: warning },
    error: { bg: alpha(error, 0.15), border: alpha(error, 0.25), text: error },
    // Pacing "ahead of target" reads as brand/info, never warning-amber — that hue is
    // reserved for the pacing tone itself (REJECTED.md: "amber holds").
    info: { bg: alpha(info, 0.15), border: alpha(info, 0.3), text: info },
  }
}

export interface MesoStatusBadge {
  /** Short status label, e.g. "On Track". */
  label: string
  /** Color treatment for the badge. */
  variant: MesoStatusBadgeVariant
}

export interface MesoStatusMetric {
  /** Cell label, e.g. "Prescribed". */
  label: string
  /** Cell value, e.g. "3×8 @ RPE 8". */
  value: string
}

export interface MesoStatusGauge {
  /** Gauge label, e.g. "Intensity". */
  label: string
  /** Fill position 0-1; the 14px marker sits at this level. */
  level: number
  /** Optional right-aligned sublabel, e.g. "Prescribed". */
  sublabel?: string
}

export interface MesoStatusCoaching {
  /** Coaching recommendation copy. */
  text: string
  /** Substrings within `text` to render in bold. */
  highlights?: string[]
}

export interface MesoStatusNextTarget {
  /** Leading glyph/emoji, e.g. "→" or "🎯". */
  icon: string
  /** Next-session target copy. */
  text: string
}

export interface MesoStatusCardProps extends ViewProps {
  /** Mesocycle name, e.g. "Hypertrophy Block". */
  mesoName: string
  /** Context line, e.g. "Week 6 of 8 · Upper/Lower". */
  mesoSubtitle: string
  /** Optional muted line under the subtitle, e.g. "+5 lb/wk ramp · basis: RP intermediate ramp". */
  basis?: string
  /** Status pill in the header. */
  statusBadge: MesoStatusBadge
  /** Prescription-vs-actual metrics rendered as a 2x2 grid. */
  metrics: MesoStatusMetric[]
  /** Intensity / volume gauges stacked vertically. */
  gauges: MesoStatusGauge[]
  /** Optional coaching recommendation box. */
  coaching?: MesoStatusCoaching
  /** Optional next-session target box. */
  nextTarget?: MesoStatusNextTarget
  className?: string
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  if (value < 0) return 0
  if (value > 1) return 1
  return value
}

/** Marker fill color by gauge zone: teal 0-0.4, amber 0.4-0.7, red 0.7-1.0. */
function getGaugeZoneColor(level: number, mode: ThemeMode): string {
  const { success, warning, error } = statusColors(mode)
  if (level >= 0.7) return error
  if (level >= 0.4) return warning
  return success
}

function MesoStatusPill({ badge }: { badge: MesoStatusBadge }) {
  const colors = statusVariants(useSurfaceMode())[badge.variant]
  return (
    <View
      // 5/3 were off the grain; this is Pill's `sm` shape, so it takes Pill's rung.
      className="flex-row items-center gap-inline-sm px-squish-x-sm py-squish-y-sm"
      style={{
        borderRadius: 4,
        borderWidth: 1,
        backgroundColor: colors.bg,
        borderColor: colors.border,
      }}
      testID="meso-status-card-badge"
    >
      <View accessibilityElementsHidden>
        {badge.variant === 'info' ? (
          // StatusDot has no `info` variant (out of this change's scope); a plain
          // 8px fill matches its `sm` solid-dot look.
          <View
            style={{ width: 8, height: 8, borderRadius: 9999, backgroundColor: colors.text }}
            testID="status-dot"
          />
        ) : (
          <StatusDot variant={badge.variant} size="sm" />
        )}
      </View>
      <Text
        style={{
          fontSize: 10,
          fontFamily: inlineFont('sans'),
          fontWeight: '700',
          letterSpacing: 0.3,
          color: colors.text,
        }}
      >
        {badge.label}
      </Text>
    </View>
  )
}

function MesoMetricItem({ metric }: { metric: MesoStatusMetric }) {
  return (
    <View style={{ width: '48%' }} testID="meso-status-card-metric">
      <Text
        className="text-text-tertiary"
        style={{
          fontSize: 10,
          fontFamily: inlineFont('sans'),
          fontWeight: '600',
          letterSpacing: 0.5,
          textTransform: 'uppercase',
        }}
      >
        {metric.label}
      </Text>
      <Text
        className="text-text-primary mt-0.5"
        style={{
          fontSize: 13,
          fontFamily: inlineFont('sans'),
          fontWeight: '600',
        }}
      >
        {metric.value}
      </Text>
    </View>
  )
}

function Gauge({ gauge }: { gauge: MesoStatusGauge }) {
  const level = clamp01(gauge.level)
  const percentage = Math.round(level * 100)
  const mode = useSurfaceMode()
  const markerColor = getGaugeZoneColor(level, mode)
  return (
    <View
      className="gap-1.5"
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percentage }}
      accessibilityLabel={`${gauge.label}: ${percentage}%`}
      aria-valuenow={percentage}
      aria-valuemin={0}
      aria-valuemax={100}
      testID="meso-status-card-gauge"
    >
      <View className="flex-row items-center justify-between" accessibilityElementsHidden>
        <Text
          className="text-text-secondary"
          style={{
            fontSize: 10,
            fontFamily: inlineFont('sans'),
            fontWeight: '500',
            letterSpacing: 0.5,
            textTransform: 'uppercase',
          }}
        >
          {gauge.label}
        </Text>
        {gauge.sublabel != null && (
          <Text
            className="text-text-tertiary"
            style={{
              fontSize: 10,
              fontFamily: inlineFont('sans'),
              fontWeight: '500',
            }}
          >
            {gauge.sublabel}
          </Text>
        )}
      </View>

      <View
        style={
          {
            height: 8,
            borderRadius: 4,
            position: 'relative',
            ...surfaceGradient.statusTrack(mode),
          } as ViewStyle
        }
        accessibilityElementsHidden
      >
        <View
          style={{
            position: 'absolute',
            left: '50%',
            top: 0,
            bottom: 0,
            width: 1,
            // optical: centres the 1px hairline on `left: 50%`, not its left edge.
            marginLeft: -0.5,
            backgroundColor: alpha(primitiveColors.white, 0.3),
          }}
          testID="meso-status-card-gauge-center"
        />
        <View
          className="border-text-primary"
          style={{
            position: 'absolute',
            left: `${percentage}%`,
            top: -3,
            // optical: half the 14px knob, centring it on `left: percentage%`.
            marginLeft: -7,
            width: 14,
            height: 14,
            borderRadius: 9999,
            borderWidth: 2,
            backgroundColor: markerColor,
            // A knob resting on the gauge: lift, with the ring as its edge.
            ...liftStyle(1, mode, { rim: 0 }),
          }}
          testID="meso-status-card-gauge-marker"
        />
      </View>
    </View>
  )
}

function MesoStatusHeader({
  mesoName,
  mesoSubtitle,
  basis,
  statusBadge,
}: {
  mesoName: string
  mesoSubtitle: string
  basis?: string
  statusBadge: MesoStatusBadge
}) {
  const basisColor = useOnSurfaceColor('secondary')
  return (
    <View testID="meso-status-card-header">
      <View className="flex-row items-center justify-between gap-inline-md">
        <Text
          className="text-text-primary"
          style={{
            flexShrink: 1,
            fontSize: 15,
            fontFamily: inlineFont('heading'),
            fontWeight: '700',
          }}
          testID="meso-status-card-name"
        >
          {mesoName}
        </Text>
        <MesoStatusPill badge={statusBadge} />
      </View>
      <Text
        className="text-text-secondary mt-stack-sm"
        style={{
          fontSize: 12,
          fontFamily: inlineFont('sans'),
        }}
        testID="meso-status-card-subtitle"
      >
        {mesoSubtitle}
      </Text>
      {basis != null && (
        <Text
          className="mt-0.5"
          style={{
            fontSize: 11,
            fontFamily: inlineFont('sans'),
            color: basisColor,
          }}
          testID="meso-status-card-basis"
        >
          {basis}
        </Text>
      )}
    </View>
  )
}

/**
 * Mesocycle context card for a specific exercise: prescription vs actual
 * metrics, intensity/volume gauges, and coaching guidance. Composes the titan
 * `Card` plus the Workout `StatusDot`, and renders the §25 gauge (8px track,
 * 50% center line, 14px marker) inline since that visual differs from the
 * IntensityBar/DeviationBar primitives.
 *
 * @example
 * <MesoStatusCard
 *   mesoName="Hypertrophy Block"
 *   mesoSubtitle="Week 6 of 8 · Upper/Lower"
 *   statusBadge={{ label: 'On Track', variant: 'success' }}
 *   metrics={[
 *     { label: 'Prescribed', value: '3×8 @ RPE 8' },
 *     { label: 'Actual', value: '3×8 @ 185 lbs' },
 *   ]}
 *   gauges={[{ label: 'Intensity', level: 0.7, sublabel: 'Actual' }]}
 *   coaching={{ text: 'Add load next session.', highlights: ['Add load'] }}
 *   nextTarget={{ icon: '→', text: '190 lbs × 8' }}
 * />
 */
export function MesoStatusCard({
  mesoName,
  mesoSubtitle,
  basis,
  statusBadge,
  metrics,
  gauges,
  coaching,
  nextTarget,
  className,
  ...props
}: MesoStatusCardProps) {
  const mode = useSurfaceMode()
  const { success, warning } = statusColors(mode)
  return (
    <Card
      variant="outline"
      elevation={1}
      borderColor={BRAND_PRIMARY_DARK}
      className={className}
      style={
        {
          borderColor: BRAND_PRIMARY_DARK,
          borderWidth: 1,
          ...surfaceGradient.card(mode),
        } as ViewStyle
      }
      role="article"
      aria-label={`Mesocycle status for ${mesoName}`}
      testID="meso-status-card"
      {...props}
    >
      <View
        className="flex-row"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, zIndex: 1 }}
        accessibilityElementsHidden
        testID="meso-status-card-accent"
      >
        {accentStops(mode).map((color) => (
          <View key={color} style={{ flex: 1, backgroundColor: color }} />
        ))}
      </View>

      <View className="p-3.5 gap-3.5" testID="meso-status-card-body">
        <MesoStatusHeader
          mesoName={mesoName}
          mesoSubtitle={mesoSubtitle}
          basis={basis}
          statusBadge={statusBadge}
        />

        {metrics.length > 0 && (
          <View className="flex-row flex-wrap gap-inline-md" testID="meso-status-card-metrics">
            {metrics.map((metric, index) => (
              <MesoMetricItem key={`${metric.label}-${index}`} metric={metric} />
            ))}
          </View>
        )}

        {gauges.length > 0 && (
          <View className="gap-3" testID="meso-status-card-gauges">
            {gauges.map((gauge, index) => (
              <Gauge key={`${gauge.label}-${index}`} gauge={gauge} />
            ))}
          </View>
        )}

        {coaching != null && <CoachingCallout coaching={coaching} warning={warning} />}

        {nextTarget != null && <NextTargetCallout nextTarget={nextTarget} success={success} />}
      </View>
    </Card>
  )
}
