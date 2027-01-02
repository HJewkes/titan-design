import { Platform, Pressable, Text, View, type ViewProps } from 'react-native'
import { cn } from '../../../utils/cn'

/** How a day's workout stands; each has its own edge colour. */
export type DayStripStatus = 'done' | 'today' | 'missed' | 'skipped' | 'planned'

/** One day of a {@link DayStrip}. */
export interface DayStripDay {
  /** Unique in the strip, such as the date. */
  id: string
  /** The short name of the day, such as `Mon` or `Today`. */
  day: string
  /** Draws the day's name bold. */
  isToday?: boolean
  /** The workout's short name, or what the day is without one, such as `Rest`. */
  name: string
  /** How its workout stands. Without it there is no workout on the day. */
  status?: DayStripStatus
  /** A third line. `done`, `missed` and `skipped` are written without it. */
  note?: string
  /** A day without a workout that can take one: it is drawn as a tile, not as a gap. */
  isFree?: boolean
  /** The day that is open beside the strip, or that was picked. */
  isSelected?: boolean
  /** What a screen reader says, such as `Monday 4 January, Upper A, done`. */
  label: string
  /** Without it, the day is only read. */
  onPress?: () => void
}

/** Props of {@link DayStrip}. */
export interface DayStripProps extends Omit<ViewProps, 'children'> {
  /** The days, in order. */
  days: readonly DayStripDay[]
  /** Additional className on the row. */
  className?: string
}

const EDGE: Record<DayStripStatus, string> = {
  done: 'bg-status-success',
  today: 'bg-brand-primary',
  missed: 'bg-status-warning',
  skipped: 'bg-hairline-strong',
  planned: 'bg-hairline-strong',
}

const STATUS_NOTE: Partial<Record<DayStripStatus, string>> = {
  done: 'done',
  missed: 'missed',
  skipped: 'skipped',
}

/* eslint-disable titan/no-raw-caps -- seven days share a phone's width, at the app's approved sizes (VW-1302) */
const DAY_TEXT = 'font-body text-center text-[13px] leading-[17px]'
const NAME_TEXT = 'font-body text-center text-sm leading-[18px]'
const NOTE_TEXT = 'font-body text-center text-[11px] leading-[14px] text-text-secondary'
/* eslint-enable titan/no-raw-caps */
const STRONG = 'font-bold text-text-primary'
const DIM = 'text-text-secondary'

/**
 * DayStrip — the days of one week side by side: a coloured edge for how each day's workout
 * stands, its name, and a press that opens it. The caller owns the dates and the words.
 *
 * @example
 * <DayStrip days={[{ id: '2027-01-04', day: 'Mon', name: 'Upper', status: 'done', label: 'Monday, Upper A, done' }]} />
 */
export function DayStrip({ days, className, ...props }: DayStripProps) {
  return (
    <View {...props} className={cn('flex-row gap-[5px]', className)}>
      {days.map((day) => (
        <DayTile key={day.id} {...day} />
      ))}
    </View>
  )
}

function DayTile(day: DayStripDay) {
  const { status, isSelected = false, isFree = false, label, onPress } = day
  const hasFace = status !== undefined || isFree
  const face = cn(
    'min-h-[66px] min-w-0 flex-1 items-center gap-[3px] overflow-hidden rounded-md pb-2',
    hasFace && 'bg-surface-raised',
    isSelected && 'bg-brand-primary-subtle'
  )
  if (onPress === undefined) {
    return (
      <View
        className={face}
        accessible
        accessibilityRole={Platform.OS === 'web' ? 'image' : 'text'}
        accessibilityLabel={label}
      >
        <DayWords {...day} />
      </View>
    )
  }
  return (
    <Pressable
      className={cn(face, 'active:opacity-70 web:hover:opacity-80')}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isSelected }}
      aria-pressed={isSelected}
    >
      <DayWords {...day} />
    </Pressable>
  )
}

function DayWords({ day, isToday = false, name, status, note }: DayStripDay) {
  const said = note ?? (status && STATUS_NOTE[status])
  return (
    <>
      <View className={cn('mb-[3px] h-[5px] self-stretch', status && EDGE[status])} />
      <Text className={cn(DAY_TEXT, isToday ? STRONG : DIM)}>{day}</Text>
      <Text className={cn(NAME_TEXT, status ? STRONG : DIM)}>{name}</Text>
      {said !== undefined && <Text className={NOTE_TEXT}>{said}</Text>}
    </>
  )
}
