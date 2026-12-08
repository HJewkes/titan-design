import type { BandCut, Curves, Stretch } from './band'
import type { Pt } from './math'
import type { Cubic } from './monotone'
import { ribbon, strand } from './paths'
import type { Band, FrameContext } from './scene'
import { slabOffset, slabPoint } from './slab'
import type { BodyRun, PathData, SeriesFrame, ZoneKey, ZoneShape } from './types'

/** Darkening of each surface when it is edge-on to the viewer, 0 to 1. Set by eye, not measured. */
const FRONT_SHADE = 0.36
const WALL_SHADE = 0.3
const END_SHADE = 0.12
/** How far back from the cut the slab's fade reaches, as a share of the width. */
const BODY_FADE_LENGTH = 0.6
/** How far the part past the cut drifts right as it fades, as a share of the width. */
const TAIL_DRIFT_FRACTION = 0.03

type Mapper = (p: Pt) => Pt

function zoneShapes(zones: ZoneKey[], curves: Curves, mapPoint: Mapper): ZoneShape[] {
  return zones
    .map((zone, j) => ({ zone, path: ribbon(curves[j]!, curves[j + 1]!, mapPoint, mapPoint) }))
    .filter((shape) => shape.path.length > 0)
}

/** The flat end of a stretch that stops before the cut: one quad per zone across the thickness. */
function endFace(zones: ZoneKey[], curves: Curves, front: Mapper, back: Mapper): ZoneShape[] {
  const ends = curves.map((curve) => curve[curve.length - 1]?.p1)
  return zones.flatMap((zone, j) => {
    const [low, high] = [ends[j], ends[j + 1]]
    if (!low || !high) return []
    const [a, b, c, d] = [front(low), front(high), back(high), back(low)]
    const path: PathData = [
      ['M', a.x, a.y],
      ['L', b.x, b.y],
      ['L', c.x, c.y],
      ['L', d.x, d.y],
      ['Z'],
    ]
    return [{ zone, path }]
  })
}

function bodyRun(
  zones: ZoneKey[],
  { curves, open }: Stretch,
  front: Mapper,
  back: Mapper,
  turned: boolean
): BodyRun {
  const edges = [curves[0]!, curves[curves.length - 1]!]
  return {
    zones: zoneShapes(zones, curves, front),
    walls: turned
      ? edges.map((edge) => ribbon(edge, edge, front, back)).filter((wall) => wall.length > 0)
      : [],
    end: turned && open ? endFace(zones, curves, front, back) : [],
  }
}

/** The slab left of the cut: its front, and once it turns, the walls along its low and high edges. */
export function buildBody(
  band: Band,
  cut: BandCut,
  { pose, tracks, scene }: FrameContext
): SeriesFrame['body'] {
  const front: Mapper = (p) => slabPoint(pose, p, band.depth + pose.halfDepth)
  const back: Mapper = (p) => slabPoint(pose, p, band.depth - pose.halfDepth)
  const turned = tracks.pitch > 0
  const farX = pose.pivot.x - BODY_FADE_LENGTH * scene.layout.width
  return {
    runs: cut.before.map((stretch) => bodyRun(band.zones, stretch, front, back, turned)),
    shade: FRONT_SHADE * (1 - pose.axes.frontFacing),
    wallShade: WALL_SHADE,
    endShade: END_SHADE * (1 - pose.axes.faceFacing),
    fade: {
      from: slabPoint(pose, { x: farX, y: pose.pivot.y }, band.depth),
      to: slabOffset(pose, 0, 0, band.depth),
      far: 1 - tracks.bodyFarFade,
      near: 1 - tracks.bodyNearFade,
    },
  }
}

const tailDrift = ({ tracks, scene }: FrameContext): Mapper => {
  const drift = tracks.tailFade * TAIL_DRIFT_FRACTION * scene.layout.width
  return (p) => ({ x: p.x + drift, y: p.y })
}

/** The band right of the cut, which stays flat, drifts and fades. */
export function buildTail(band: Band, cut: BandCut, ctx: FrameContext): SeriesFrame['tail'] {
  const drifted = tailDrift(ctx)
  return {
    zones: cut.after.flatMap((curves) => zoneShapes(band.zones, curves, drifted)),
    opacity: 1 - ctx.tracks.tailFade,
  }
}

const outerPair = (curves: Curves): Cubic[][] => [curves[0]!, curves[curves.length - 1]!]

/**
 * With several series, each band's low and high boundary is also drawn as a line over every fill
 * while the bands lie flat, so that an interval can be followed where another band covers it.
 * The lines go as the bands turn solid.
 */
export function buildEdges(band: Band, cut: BandCut, ctx: FrameContext): SeriesFrame['edges'] {
  const opacity = ctx.scene.bands.length > 1 ? 1 - ctx.tracks.solid : 0
  if (opacity <= 0) return { paths: [], opacity: 0 }
  const front: Mapper = (p) => slabPoint(ctx.pose, p, band.depth + ctx.pose.halfDepth)
  const drifted = tailDrift(ctx)
  const before = cut.before.flatMap(({ curves }) =>
    outerPair(curves).map((edge) => strand(edge, front))
  )
  const after = cut.after.flatMap((curves) =>
    outerPair(curves).map((edge) => strand(edge, drifted))
  )
  return { paths: [...before, ...after].filter((path) => path.length > 0), opacity }
}
