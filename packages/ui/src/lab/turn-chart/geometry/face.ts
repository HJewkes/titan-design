import type { BandCut } from './band'
import { lerp } from './math'
import type { Band, FrameContext } from './scene'
import { faceMatrix } from './slab'
import type { SeriesFrame } from './types'

/** Darkening of the cut face when it is edge-on to the viewer. Set by eye, not measured. */
const FACE_SHADE = 0.12
/** Gap between the bar and the track pieces either side of it, px. */
const CAP_GAP = 3

/**
 * Offsets along the face's value axis, or null when the series has no interval at the focus. The
 * cut sits a dot's radius past the focus, so its shape differs slightly from the focus interval;
 * the zoom moves from one to the other before scaling.
 */
export function faceOffsets(
  band: Band,
  cut: BandCut,
  { pose, tracks }: FrameContext
): number[] | null {
  const { target } = band
  if (!cut.at || !target) return null
  return cut.at.map(
    (p, j) => pose.scale * lerp(pose.pivot.y - p.y, target.bounds[j]! / pose.fullScale, tracks.zoom)
  )
}

/** The cut end of the slab, which becomes the slice bar. Without an interval it is an empty track. */
export function buildFace(
  band: Band,
  offsets: number[] | null,
  { pose, tracks, scene }: FrameContext
): SeriesFrame['face'] {
  const { slice, sliceCentre } = scene
  const track = { from: slice.trackFrom - sliceCentre.x, to: slice.trackTo - sliceCentre.x }
  const around = (first: number, last: number) =>
    [
      { from: track.from, to: first - CAP_GAP },
      { from: last + CAP_GAP, to: track.to },
    ].filter((cap) => cap.to - cap.from > 1)
  return {
    visible: offsets ? tracks.pitch > 0 : tracks.finish > 0,
    matrix: faceMatrix(pose, band.depth),
    segments: offsets
      ? band.zones.map((zone, j) => ({ zone, from: offsets[j]!, to: offsets[j + 1]! }))
      : [],
    caps: offsets ? around(offsets[0]!, offsets[offsets.length - 1]!) : [track],
    capOpacity: tracks.finish,
    half: pose.halfDepth,
    radius: tracks.finish,
    shade: FACE_SHADE * (1 - pose.axes.faceFacing),
  }
}
