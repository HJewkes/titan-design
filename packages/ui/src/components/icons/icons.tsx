import { Circle, Path, Rect } from '../../utils/svg'
import { SvgIcon, type IconProps } from './SvgIcon'

export { SearchIcon, DatabaseIcon, ChartIcon } from './consoleIcons'
export { CheckMark, type CheckMarkProps } from './CheckMark'
export { CircleCheckIcon, OctagonXIcon, CircleDashedIcon } from './statusIcons'
export { PlayIcon, TimerIcon, VolumeOffIcon } from './mediaIcons'
export { EllipsisIcon } from './navIcons'

/**
 * Voltras brand mark — the ◇ diamond (outline). Pass `fill` for a solid mark.
 */
export function VoltrasMark({ size = 14, ...props }: IconProps) {
  return (
    <SvgIcon size={size} {...props}>
      <Path d="M12 2 22 12 12 22 2 12Z" />
    </SvgIcon>
  )
}

/**
 * Bluetooth glyph (stroked) — e.g. device-connection state (color via `currentColor`).
 */
export function BluetoothIcon({ size = 18, ...props }: IconProps) {
  return (
    <SvgIcon size={size} {...props}>
      <Path d="M7 7 17 17 12 22 12 2 17 7 7 17" />
    </SvgIcon>
  )
}

/** Dumbbell glyph (mirrors lucide-react `Dumbbell`). Outline-only by default. */
export function DumbbellIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="M14.4 14.4 9.6 9.6" />
      <Path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z" />
      <Path d="m21.5 21.5-1.4-1.4" />
      <Path d="M3.9 3.9 2.5 2.5" />
      <Path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z" />
    </SvgIcon>
  )
}

/** Star glyph (mirrors lucide-react `Star`). Pass `fill` for a solid star. */
/**
 * The star glyph's path, in the icon viewBox. Exported so a chart can draw the SAME star
 * as the PR badge from one source instead of a second hand-drawn polygon.
 */
export const STAR_ICON_PATH =
  'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z'

/** Ink box of {@link STAR_ICON_PATH} inside the viewBox, measured once in Chromium. */
export const STAR_ICON_BOX = { x: 1.998, y: 2, width: 20.002, height: 19.072 }

export function StarIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d={STAR_ICON_PATH} />
    </SvgIcon>
  )
}

/** Activity / pulse-line glyph (mirrors lucide-react `Activity`). Shell S2 nav → Live. */
export function ActivityIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </SvgIcon>
  )
}

/** History / clock-arrow glyph (mirrors lucide-react `History`). Shell S2 nav → Review. */
export function HistoryIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <Path d="M3 3v5h5" />
      <Path d="M12 7v5l4 2" />
    </SvgIcon>
  )
}

/** Layers / stack glyph (mirrors lucide-react `Layers`). Shell S2 nav → Program (mesocycle stack). */
export function LayersIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
      <Path d="m6.08 9.5-3.49 1.59a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83l-3.5-1.59" />
      <Path d="m6.08 14.5-3.49 1.59a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83l-3.5-1.59" />
    </SvgIcon>
  )
}

/** Standing-figure glyph (mirrors lucide-react `PersonStanding`). Shell S2 nav → Body (muscle map). */
export function PersonStandingIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Circle cx="12" cy="5" r="1" />
      <Path d="m9 20 3-6 3 6" />
      <Path d="m6 8 6 2 6-2" />
      <Path d="M12 10v4" />
    </SvgIcon>
  )
}

/** Balance-scale glyph (mirrors lucide-react `Scale`). ExerciseIndicator → `imbalance`. */
export function ScaleIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <Path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <Path d="M7 21h10" />
      <Path d="M12 3v18" />
      <Path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
    </SvgIcon>
  )
}

/** Warning-triangle glyph (mirrors lucide-react `AlertTriangle`). ExerciseIndicator → `overshoot`. */
export function AlertTriangleIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <Path d="M12 9v4" />
      <Path d="M12 17h.01" />
    </SvgIcon>
  )
}

/** Down-trend glyph (mirrors lucide-react `TrendingDown`). ExerciseIndicator → `velocity-loss`. */
export function TrendingDownIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="M16 17h6v-6" />
      <Path d="m22 17-8.5-8.5-5 5L2 7" />
    </SvgIcon>
  )
}

/** Up-trend glyph (mirrors lucide-react `TrendingUp`). The gain phase's mark (VW-455). */
export function TrendingUpIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="M16 7h6v6" />
      <Path d="m22 7-8.5 8.5-5-5L2 17" />
    </SvgIcon>
  )
}

/** Two-arrow cycle glyph (mirrors lucide-react `Repeat`). The recomposition phase's mark (VW-455). */
export function RepeatIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="m17 2 4 4-4 4" />
      <Path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <Path d="m7 22-4-4 4-4" />
      <Path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </SvgIcon>
  )
}

/** Slashed-circle glyph (mirrors lucide-react `CircleSlash`). ExerciseIndicator → `missed-reps`. */
export function CircleSlashIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Circle cx="12" cy="12" r="10" />
      <Path d="m9 15 6-6" />
    </SvgIcon>
  )
}

/** Medal glyph (mirrors lucide-react `Award`). ExerciseIndicator → `pr`. */
export function AwardIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526" />
      <Circle cx="12" cy="8" r="6" />
    </SvgIcon>
  )
}

/** Info-circle glyph (mirrors lucide-react `Info`). ExerciseIndicator → `info`. */
export function InfoIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Circle cx="12" cy="12" r="10" />
      <Path d="M12 16v-4" />
      <Path d="M12 8h.01" />
    </SvgIcon>
  )
}

// ---------------------------------------------------------------------------
// VW-385 · Goal priority marks — `GoalPriorityIcon`'s three glyphs. Each reads
// at wall distance as a shape, not as a detail: rings, two rules, two chevrons.
// ---------------------------------------------------------------------------

/** Concentric-rings glyph (mirrors lucide-react `Target`). Goal priority → specialize. */
export function TargetIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Circle cx="12" cy="12" r="10" />
      <Circle cx="12" cy="12" r="6" />
      <Circle cx="12" cy="12" r="2" />
    </SvgIcon>
  )
}

/** Two-rules glyph (mirrors lucide-react `Equal`). Goal priority → maintain. */
export function EqualIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="M5 9h14" />
      <Path d="M5 15h14" />
    </SvgIcon>
  )
}

/** Double-chevron-down glyph (mirrors lucide-react `ChevronsDown`). Goal priority → deprioritize. */
export function ChevronsDownIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="m7 6 5 5 5-5" />
      <Path d="m7 13 5 5 5-5" />
    </SvgIcon>
  )
}

/** Chevron-left glyph (mirrors lucide-react `ChevronLeft`). Go-back affordance, e.g. a carousel's previous card. */
export function ChevronLeftIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="m15 18-6-6 6-6" />
    </SvgIcon>
  )
}

/** Chevron-right glyph (mirrors lucide-react `ChevronRight`). Go-to affordance, e.g. back to live. */
export function ChevronRightIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="m9 18 6-6-6-6" />
    </SvgIcon>
  )
}

// ---------------------------------------------------------------------------
// AW-132 · App brand marks — the mark half of a `BrandLockup` for each app that
// is likely to mount the shell. Sized 14 by default, like `VoltrasMark`.
// ---------------------------------------------------------------------------

/** Headphones glyph (mirrors lucide-react `Headphones`). Audiobook brand mark. */
export function HeadphonesIcon({ size = 14, ...props }: IconProps) {
  return (
    <SvgIcon size={size} {...props}>
      <Path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5a9 9 0 0 1 18 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />
    </SvgIcon>
  )
}

/** Kanban board glyph (mirrors lucide-react `SquareKanban`). Active-work brand mark. */
export function KanbanIcon({ size = 14, ...props }: IconProps) {
  return (
    <SvgIcon size={size} {...props}>
      <Rect width="18" height="18" x="3" y="3" rx="2" />
      <Path d="M8 7v7" />
      <Path d="M12 7v4" />
      <Path d="M16 7v9" />
    </SvgIcon>
  )
}

/** Robot glyph (mirrors lucide-react `Bot`). Agent-dashboard brand mark. */
export function BotIcon({ size = 14, ...props }: IconProps) {
  return (
    <SvgIcon size={size} {...props}>
      <Path d="M12 8V4H8" />
      <Rect width="16" height="12" x="4" y="8" rx="2" />
      <Path d="M2 14h2" />
      <Path d="M20 14h2" />
      <Path d="M15 13v2" />
      <Path d="M9 13v2" />
    </SvgIcon>
  )
}

/** Brain glyph (mirrors lucide-react `Brain`). Brain-app brand mark. */
export function BrainIcon({ size = 14, ...props }: IconProps) {
  return (
    <SvgIcon size={size} {...props}>
      <Path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
      <Path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
      <Path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4" />
    </SvgIcon>
  )
}
