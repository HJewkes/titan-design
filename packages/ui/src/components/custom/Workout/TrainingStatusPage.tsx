// Font mapping: font-heading=Space Grotesk, font-body=Nunito Sans (UI), font-sans=Inter (body)
import { useMemo, useState } from 'react'
import { View, Text, type ViewProps } from 'react-native'
import { BodyMap, TYPE_RAMP, type BodyMapData, type BodyMapSize } from './BodyMap'
import {
  BodyMapDetailPanel,
  type ContributingExercise,
  type UpcomingExercise,
} from './BodyMapDetailPanel'
import { MesoStatusCard, type MesoStatusCardProps } from './MesoStatusCard'
import { useSurfaceMode } from '../../ui/surface/SurfaceContext'
import {
  MuscleGroup,
  VOLUME_STATUSES,
  VOLUME_STATUS_LABELS,
  getHeatmapColor,
  volumeStatusDotStyle,
  type VolumeLandmarks,
  type VolumeStatus,
} from './muscleTaxonomy'
import { inlineFont } from '../../../theme/inline-font'

/** Volume statuses in display order for the legend and summary cards. */
const STATUS_ORDER = VOLUME_STATUSES.filter((status) => status !== 'untrained')

/** One muscle's full volume picture — feeds the body maps and the detail panel. */
export interface TrainingStatusMuscle {
  /** Detailed muscle group (drives the SVG heatmap + panel identity). */
  muscleGroup: MuscleGroup
  /** Human-readable name for the legend, summary, and panel title. */
  displayName: string
  /** Which body-map view the muscle belongs to. */
  side: 'front' | 'back'
  /** Heatmap intensity 0-1. */
  intensity: number
  /** Weekly-volume status relative to the landmarks. */
  volumeStatus: VolumeStatus
  /** Weekly effective sets logged. */
  weeklySets: number
  /** Volume landmarks (weekly working sets). */
  landmarks: VolumeLandmarks
  /** Last trained label, e.g. "2 days ago". */
  lastTrained?: string
  /** Weekly volume history for the panel sparkline. */
  weeklyHistory?: number[]
  /** Exercises contributing to this muscle's volume. */
  contributingExercises?: ContributingExercise[]
  /** Upcoming exercises targeting this muscle. */
  upcomingExercises?: UpcomingExercise[]
}

/** Derived, page-level roll-up of the tracked muscles. */
export interface TrainingStatusSummary {
  /** Total weekly effective sets across all tracked muscles. */
  totalWeeklySets: number
  /** Number of muscles being tracked. */
  trackedMuscles: number
  /** Count of muscles per volume status. */
  statusCounts: Record<VolumeStatus, number>
}

export interface TrainingStatusPageProps extends ViewProps {
  /** Page heading. */
  title?: string
  /** Mesocycle context banner shown at the top. */
  meso: MesoStatusCardProps
  /** Muscles tracked this week. */
  muscles: TrainingStatusMuscle[]
  /** Presentation size: 'phone' (default, fixed 390px width) or 'wall' (fluid, larger body maps). */
  size?: BodyMapSize
  className?: string
}

/** Roll up per-muscle rows into the page summary (pure, testable). */
export function deriveTrainingSummary(muscles: TrainingStatusMuscle[]): TrainingStatusSummary {
  const statusCounts: Record<VolumeStatus, number> = {
    untrained: 0,
    noverdict: 0,
    behind: 0,
    ontrack: 0,
    target: 0,
    approaching: 0,
    over: 0,
  }
  let totalWeeklySets = 0
  for (const muscle of muscles) {
    totalWeeklySets += muscle.weeklySets
    statusCounts[muscle.volumeStatus] += 1
  }
  return { totalWeeklySets, trackedMuscles: muscles.length, statusCounts }
}

/** Project the muscle rows for one side into `BodyMap` heatmap data. */
export function toBodyMapData(
  muscles: TrainingStatusMuscle[],
  side: 'front' | 'back'
): BodyMapData[] {
  return muscles
    .filter((muscle) => muscle.side === side)
    .map(({ muscleGroup, intensity, volumeStatus, weeklySets }) => ({
      muscleGroup,
      intensity,
      volumeStatus,
      weeklySets,
    }))
}

const SUMMARY_CARDS: Array<{
  key: keyof TrainingStatusSummary['statusCounts'] | 'total'
  label: string
}> = [
  { key: 'total', label: 'Weekly Sets' },
  { key: 'target', label: 'Target Met' },
  { key: 'behind', label: 'Behind' },
  { key: 'over', label: 'Over MRV' },
]

function SummaryCards({ summary }: { summary: TrainingStatusSummary }) {
  return (
    <View className="flex-row flex-wrap gap-inline-md" testID="training-status-page-summary">
      {SUMMARY_CARDS.map(({ key, label }) => {
        const value = key === 'total' ? summary.totalWeeklySets : summary.statusCounts[key]
        return (
          <View
            key={key}
            className="bg-surface-elevated border-hairline p-inset-md"
            style={{
              flexGrow: 1,
              flexBasis: '46%',
              borderRadius: 10,
              borderWidth: 1,
            }}
            testID={`training-status-page-summary-${key}`}
          >
            <Text
              className="text-text-primary"
              style={{
                fontSize: 22,
                fontFamily: inlineFont('heading'),
                fontWeight: '700',
              }}
            >
              {value}
            </Text>
            <Text
              className="text-text-tertiary mt-0.5"
              style={{
                fontSize: 11,
                fontFamily: inlineFont('sans'),
                fontWeight: '600',
                letterSpacing: 0.4,
                textTransform: 'uppercase',
              }}
            >
              {label}
            </Text>
          </View>
        )
      })}
    </View>
  )
}

function StatusLegend({ size = 'phone' }: { size?: BodyMapSize }) {
  const ramp = TYPE_RAMP[size]
  const surfaceMode = useSurfaceMode()
  return (
    <View
      className="flex-row flex-wrap"
      style={{ gap: 10 * ramp, justifyContent: 'center' }}
      testID="training-status-page-legend"
    >
      {STATUS_ORDER.map((status) => (
        <View
          key={status}
          className="flex-row items-center"
          style={{ gap: 5 * ramp }}
          testID={`training-status-page-legend-${status}`}
        >
          <View
            style={{
              width: 8 * ramp,
              height: 8 * ramp,
              borderRadius: 9999,
              ...volumeStatusDotStyle(status, getHeatmapColor(status, surfaceMode), 1.5 * ramp),
            }}
            accessibilityElementsHidden
            testID={`training-status-page-legend-${status}-dot`}
          />
          <Text
            className="text-text-secondary"
            style={{
              fontSize: 11 * ramp,
              fontFamily: inlineFont('sans'),
              textTransform: 'capitalize',
            }}
          >
            {VOLUME_STATUS_LABELS[status]}
          </Text>
        </View>
      ))}
    </View>
  )
}

interface BodyMapColumnProps {
  side: 'front' | 'back'
  muscles: TrainingStatusMuscle[]
  selected: MuscleGroup | null
  onSelect: (muscle: MuscleGroup) => void
  size?: BodyMapSize
}

function BodyMapColumn({ side, muscles, selected, onSelect, size }: BodyMapColumnProps) {
  const data = useMemo(() => toBodyMapData(muscles, side), [muscles, side])
  return (
    <View style={{ flexGrow: 1, flexBasis: '46%' }} testID={`training-status-page-bodymap-${side}`}>
      <BodyMap
        data={data}
        view={side}
        onMusclePress={onSelect}
        highlightedMuscle={selected}
        mode="detailed"
        size={size}
      />
    </View>
  )
}

/**
 * TrainingStatusPage — a body-map training dashboard that composes the
 * mesocycle context banner (`MesoStatusCard`), side-by-side front/back
 * `BodyMap`s with a shared heatmap legend, per-status summary cards, and a
 * tap-to-detail `BodyMapDetailPanel`. Tapping any muscle (SVG or legend chip)
 * opens the slide-up panel for that group; the summary is derived from the
 * supplied muscle rows.
 *
 * @example
 * <TrainingStatusPage meso={meso} muscles={muscles} />
 */
export function TrainingStatusPage({
  title = 'Training Status',
  meso,
  muscles,
  size = 'phone',
  className,
  ...props
}: TrainingStatusPageProps) {
  const [selected, setSelected] = useState<MuscleGroup | null>(null)
  const summary = useMemo(() => deriveTrainingSummary(muscles), [muscles])
  const active = selected != null ? (muscles.find((m) => m.muscleGroup === selected) ?? null) : null

  return (
    <View
      className={['bg-background-base', className].filter(Boolean).join(' ')}
      style={{ position: 'relative', ...(size === 'phone' ? { width: 390 } : {}) }}
      accessibilityRole={'main' as ViewProps['accessibilityRole']}
      aria-label={title}
      testID="training-status-page"
      {...props}
    >
      <View className="p-gutter-sm gap-stack-lg" testID="training-status-page-content">
        <Text
          accessibilityRole="header"
          className="text-text-primary"
          style={{
            fontSize: 20,
            fontFamily: inlineFont('heading'),
            fontWeight: '700',
          }}
          testID="training-status-page-title"
        >
          {title}
        </Text>

        <MesoStatusCard {...meso} />

        <SummaryCards summary={summary} />

        <View
          className="bg-surface-elevated border-hairline p-inset-md gap-3"
          style={{
            borderWidth: 1,
            borderRadius: 12,
          }}
          testID="training-status-page-bodymaps"
        >
          <View className="flex-row gap-inline-md">
            <BodyMapColumn
              side="front"
              muscles={muscles}
              selected={selected}
              onSelect={setSelected}
              size={size}
            />
            <BodyMapColumn
              side="back"
              muscles={muscles}
              selected={selected}
              onSelect={setSelected}
              size={size}
            />
          </View>
          <StatusLegend size={size} />
        </View>
      </View>

      {active != null && (
        <BodyMapDetailPanel
          muscleGroup={active.muscleGroup}
          displayName={active.displayName}
          weeklySets={active.weeklySets}
          landmarks={active.landmarks}
          volumeStatus={active.volumeStatus}
          lastTrained={active.lastTrained}
          weeklyHistory={active.weeklyHistory}
          contributingExercises={active.contributingExercises}
          upcomingExercises={active.upcomingExercises}
          isOpen
          onClose={() => setSelected(null)}
        />
      )}
    </View>
  )
}
