import { boundsAtCut, cutBand, type BandCut } from './band'
import { levelFor } from './bins'
import { buildBody, buildEdges, buildTail } from './body'
import { buildFace, faceOffsets } from './face'
import { buildSliceLabels } from './labels'
import { buildLine } from './line'
import { buildMarker, focusDotRadius } from './marker'
import { lerp, type Pt } from './math'
import { PAN_FRACTION, THIN_SLAB } from './measured'
import { scalesAt } from './scales'
import { prepareScene, type Band, type FrameContext, type FrameOptions, type Scene } from './scene'
import { slabAxes, type SlabPose } from './slab'
import { buildTicks } from './ticks'
import { turnTracks, type TurnTracks } from './timeline'
import type { Frame, SeriesFrame, TurnLayout, TurnModel, TurnState } from './types'

export type { FrameOptions } from './scene'

/** The zoom is the slice intervals' length over the bands' height at the cut; this keeps a hairline band from dividing by nothing. */
const MIN_BAND_PX = 1

/**
 * The slabs turn as one about the middle of everything they show on the cut, and zoom until that
 * is as long as the slice intervals taken together.
 */
function slabPose(ats: (Pt[] | null)[], cutX: number, scene: Scene, tracks: TurnTracks): SlabPose {
  const cuts = ats.flatMap((at) => (at ? [at] : []))
  const low = cuts.length > 0 ? Math.max(...cuts.map((at) => at[0]!.y)) : scene.basis.plotBottom
  const high =
    cuts.length > 0 ? Math.min(...cuts.map((at) => at[at.length - 1]!.y)) : scene.basis.plotTop
  const pivot = { x: cutX, y: (low + high) / 2 }
  // Intervals of no width have no length to zoom to, so the slabs keep their size.
  const fullScale =
    scene.sliceLength > 0 ? scene.sliceLength / Math.max(MIN_BAND_PX, low - high) : 1
  const target = scene.sliceCentre
  return {
    fullScale,
    axes: slabAxes(tracks.pitch, tracks.yaw),
    pivot,
    centre: {
      x: lerp(pivot.x, target.x, tracks.shiftX),
      y: lerp(pivot.y, target.y, tracks.shiftY),
    },
    scale: lerp(1, fullScale, tracks.zoom),
    halfDepth:
      (scene.layout.barThickness / 2) * (THIN_SLAB + (1 - THIN_SLAB) * Math.sin(tracks.pitch)),
  }
}

interface FrameParts {
  ctx: FrameContext
  /** The bands at the bin level this frame draws. */
  bands: Band[]
  cuts: BandCut[]
}

/**
 * The cut is found on the raw readings, then the frame draws the coarsest bin level whose bins
 * are at most a couple of px wide on screen, counting the slab's zoom and its turn.
 */
function contextAt(scene: Scene, state: TurnState): FrameParts {
  const tracks = turnTracks(state.turn)
  const scales = scalesAt(scene.basis, state.zoom)
  const pan = tracks.pan * PAN_FRACTION * scene.layout.width
  const focusX = scales.xOf(scene.basis.focusT) - pan
  const cutX = focusX + focusDotRadius(scales) + 1
  const ats = scene.bands.map((band) => boundsAtCut(band, scales, pan, cutX))
  const pose = slabPose(ats, cutX, scene, tracks)
  const ctx: FrameContext = { scene, tracks, scales, pan, focusX, cutX, pose }
  // Px per unit of time on screen: the slab's zoom, foreshortened as its time axis swings edge-on.
  const onScreen = scales.pxPerUnit * pose.scale * pose.axes.time.x
  const level = levelFor(scene.basis.gap, onScreen, scene.levels.length)
  const bands = scene.levels[level] ?? scene.bands
  return { ctx, bands, cuts: bands.map((band, k) => cutBand(band, ats[k]!, ctx)) }
}

function seriesFrame(band: Band, cut: BandCut, ctx: FrameContext): SeriesFrame {
  const offsets = faceOffsets(band, cut, ctx)
  const marker = buildMarker(band, ctx)
  return {
    key: band.key,
    body: buildBody(band, cut, ctx),
    tail: buildTail(band, cut, ctx),
    edges: buildEdges(band, cut, ctx),
    face: buildFace(band, offsets, ctx),
    line: buildLine(band, ctx),
    marker,
    sliceLabels: buildSliceLabels(band, offsets, marker, ctx),
  }
}

/** Every mark of a prepared chart for one state. `turn: 0` is the resting history view and `turn: 1` the resting slice. */
export function frameAt(scene: Scene, state: TurnState): Frame {
  const { layout, bands } = scene
  const size = {
    width: layout.width,
    height: lerp(layout.historyHeight, scene.sliceHeight, turnTracks(state.turn).collapse),
  }
  // No readings at all: a chart of the right size with nothing drawn.
  if (bands.every((band) => band.points.length === 0))
    return { ...size, turning: false, solid: 1, series: [], ticks: [] }
  const parts = contextAt(scene, state)
  const { ctx, cuts } = parts
  return {
    ...size,
    turning: ctx.tracks.pitch > 0,
    solid: ctx.tracks.solid,
    series: parts.bands.map((band, k) => seriesFrame(band, cuts[k]!, ctx)),
    ticks: buildTicks(ctx, state),
  }
}

/** Where the slabs sit for one state: their pivot, screen centre, axes and zoom. */
export function slabPoseAt(
  model: TurnModel,
  layout: TurnLayout,
  state: TurnState,
  options: FrameOptions
): SlabPose {
  return contextAt(prepareScene(model, layout, options), state).ctx.pose
}

/**
 * One frame from scratch. Pure: the same inputs give the same frame. To draw many frames of the
 * same chart, prepare the scene once with `prepareScene` and call `frameAt` for each.
 */
export function buildFrame(
  model: TurnModel,
  layout: TurnLayout,
  state: TurnState,
  options: FrameOptions
): Frame {
  return frameAt(prepareScene(model, layout, options), state)
}
