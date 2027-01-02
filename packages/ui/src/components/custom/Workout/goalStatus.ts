// The goal cards' status vocabulary: each word, its tone, and the badge a card carries.
import type { IndicatorColor } from '../../ui/indicator'
import type { PillTone } from '../../ui/pill'
import type { GoalReach } from './goalMilestone'

/**
 * The words the goals read model may say about a target: seven of pace, then three outcomes. Mirrors
 * `GoalProgressStatus` in voltras-mcp's `read-models/goal-progress.ts`.
 */
export type GoalLiftStatus =
  | 'on_track'
  | 'ahead'
  | 'behind'
  | 'tolerated'
  | 'deload_week'
  | 'calibrating'
  | 'stalled'
  | 'goal_met'
  | 'beyond_goal'
  | 'missed'

/** `neutral` is the muted tone of a missed goal, as the milestone hero draws it: never red. */
export type GoalStatusTone = Extract<PillTone, 'success' | 'warning' | 'info' | 'neutral'>

/** Shared with `GoalMuscleCard` so one vocabulary covers both cards. */
export const GOAL_STATUS_LABEL: Record<GoalLiftStatus, string> = {
  on_track: 'On track',
  ahead: 'Ahead',
  behind: 'Behind',
  tolerated: 'Tolerated',
  deload_week: 'Deload week',
  calibrating: 'Calibrating',
  stalled: 'Stalled',
  goal_met: 'Goal met',
  beyond_goal: 'Beyond goal',
  missed: 'Missed',
}

/**
 * `ahead` is info, never warning-amber — that hue is reserved for the pacing
 * tone itself (REJECTED.md, "Amber holds").
 */
export const GOAL_STATUS_TONE: Record<GoalLiftStatus, GoalStatusTone> = {
  on_track: 'success',
  ahead: 'info',
  tolerated: 'info',
  calibrating: 'info',
  deload_week: 'info',
  behind: 'warning',
  stalled: 'warning',
  goal_met: 'success',
  beyond_goal: 'info',
  missed: 'neutral',
}

/** The same tone on an `Indicator`, whose muted colour goes by another name. */
export function goalStatusLight(tone: GoalStatusTone): IndicatorColor {
  return tone === 'neutral' ? 'default' : tone
}

export function goalLiftStatusLabel(status: GoalLiftStatus): string {
  return GOAL_STATUS_LABEL[status]
}

export interface StatusBadgeSpec {
  label: string
  /** One tone for both forms: the capsule and the light it collapses to. */
  tone: GoalStatusTone
}

/**
 * Pace until a reading reaches the committed target, then the result: reaching
 * it is the hit label in success green, going past it is `Beyond goal` in the
 * `ahead` blue. Same verdict, words and tones as the milestone summary's hero —
 * both read it off `trajectoryReach`.
 */
export function goalStatusBadge(status: GoalLiftStatus, reach: GoalReach): StatusBadgeSpec {
  if (reach === 'beyond') return { label: GOAL_STATUS_LABEL.beyond_goal, tone: 'info' }
  if (reach === 'met') return { label: GOAL_STATUS_LABEL.goal_met, tone: 'success' }
  return { label: GOAL_STATUS_LABEL[status], tone: GOAL_STATUS_TONE[status] }
}
