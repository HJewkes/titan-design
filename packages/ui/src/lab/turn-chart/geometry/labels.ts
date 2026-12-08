import { MARKER_SCALE } from './marker'
import type { Band, FrameContext } from './scene'
import { slabOffset } from './slab'
import type { SeriesFrame, SliceLabel } from './types'

const LABEL_OFFSET = 15
const NO_READING = 'No reading'
const NO_INTERVAL = 'No interval'

interface Rows {
  above: number
  below: number
}

/** The interval's ends under the bar and the reading over the marker. */
function intervalLabels(
  band: Band,
  offsets: number[],
  marker: SeriesFrame['marker'],
  rows: Rows,
  { pose, scene }: FrameContext
): SliceLabel[] {
  const { formatValue } = scene.options
  const bounds = band.focus?.bounds ?? []
  const value = band.focus?.value ?? null
  const ends: SliceLabel[] = [
    {
      x: pose.centre.x + offsets[0]!,
      y: rows.below,
      text: formatValue(bounds[0]!),
      role: 'low',
      anchor: 'start',
    },
    {
      x: pose.centre.x + offsets[offsets.length - 1]!,
      y: rows.below,
      text: formatValue(bounds[bounds.length - 1]!),
      role: 'high',
      anchor: 'end',
    },
  ]
  return value === null
    ? ends
    : [
        ...ends,
        { x: marker.x, y: rows.above, text: formatValue(value), role: 'value', anchor: 'middle' },
      ]
}

/**
 * With several series each bar is named. The name sits at whichever end of the track is farther
 * from the marker, so it never runs under the value; a note about a missing reading or interval
 * takes the other end.
 */
function nameLabels(
  band: Band,
  marker: SeriesFrame['marker'],
  y: number,
  { scene }: FrameContext
): SliceLabel[] {
  const { slice, options } = scene
  const hasValue = marker.r > 0
  const nameAtEnd = hasValue && marker.x < (slice.trackFrom + slice.trackTo) / 2
  const [nameX, noteX] = nameAtEnd
    ? [slice.trackTo, slice.trackFrom]
    : [slice.trackFrom, slice.trackTo]
  const [nameAnchor, noteAnchor] = nameAtEnd
    ? (['end', 'start'] as const)
    : (['start', 'end'] as const)
  const name: SliceLabel = { x: nameX, y, text: band.label, role: 'name', anchor: nameAnchor }
  if (hasValue) return [name]
  const text = band.target
    ? (options.noReadingText ?? NO_READING)
    : (options.noIntervalText ?? NO_INTERVAL)
  return [name, { x: noteX, y, text, role: 'note', anchor: noteAnchor }]
}

/** The slice's words: numbers for the interval and the reading, and with several series, each bar's name. */
export function buildSliceLabels(
  band: Band,
  offsets: number[] | null,
  marker: SeriesFrame['marker'],
  ctx: FrameContext
): SeriesFrame['sliceLabels'] {
  const { pose, tracks, scene } = ctx
  const thickness = scene.layout.barThickness
  const row = slabOffset(pose, 0, 0, band.depth).y
  const rows = {
    above: row - thickness * MARKER_SCALE - LABEL_OFFSET / 2,
    below: row + thickness / 2 + LABEL_OFFSET,
  }
  const interval = offsets ? intervalLabels(band, offsets, marker, rows, ctx) : []
  const names = scene.bands.length > 1 ? nameLabels(band, marker, rows.above, ctx) : []
  return { opacity: tracks.finish, items: [...interval, ...names] }
}
