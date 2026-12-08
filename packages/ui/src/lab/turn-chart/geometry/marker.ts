import { lerp } from './math'
import type { HistoryScales } from './scales'
import type { Band, FrameContext } from './scene'
import { slabOffset } from './slab'
import type { SeriesFrame } from './types'

const FOCUS_DOT_SCALE = 1.7
/** Radius of the slice marker as a share of the bar's thickness. */
export const MARKER_SCALE = 0.9

/** Radius of the focus reading's dot, which also sets how far past it the band is cut. */
export const focusDotRadius = (scales: HistoryScales): number => scales.dotRadius * FOCUS_DOT_SCALE

/** The focus reading: a dot on the line that rides the slab round and grows into the slice marker. */
export function buildMarker(
  band: Band,
  { pose, scales, tracks, focusX, scene }: FrameContext
): SeriesFrame['marker'] {
  const value = band.focus?.value ?? null
  if (value === null || !band.target) return { x: 0, y: 0, r: 0, grow: tracks.finish, halo: 0 }
  const up =
    pose.scale *
    lerp(pose.pivot.y - scales.yOf(value), band.target.marker / pose.fullScale, tracks.zoom)
  const along = (focusX - pose.pivot.x) * pose.scale
  const position = slabOffset(pose, along, up, band.depth + pose.halfDepth * (1 - tracks.finish))
  return {
    ...position,
    r: lerp(focusDotRadius(scales), scene.layout.barThickness * MARKER_SCALE, tracks.finish),
    grow: tracks.finish,
    halo: 1 - tracks.haloFade,
  }
}
