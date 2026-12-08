import type { Pt } from './math'
import type { Affine } from './types'

/**
 * Screen images of the slab's three unit axes under an orthographic camera, after pitching the
 * chart back by `pitch` about its own time axis and then yawing it by `yaw` about the vertical.
 * At a quarter turn of both, the value axis lies left to right, the time axis points straight out
 * of the screen and the thickness axis points up: the cut end of the band faces the viewer.
 * The time axis stays level on screen for the whole turn.
 */
export interface SlabAxes {
  time: Pt
  value: Pt
  depth: Pt
  /** How squarely each surface faces the viewer, 0 (edge-on) to 1. */
  frontFacing: number
  faceFacing: number
  lowWallFacing: number
}

export function slabAxes(pitch: number, yaw: number): SlabAxes {
  const [sinPitch, cosPitch] = [Math.sin(pitch), Math.cos(pitch)]
  const [sinYaw, cosYaw] = [Math.sin(yaw), Math.cos(yaw)]
  return {
    time: { x: cosYaw, y: 0 },
    value: { x: sinPitch * sinYaw, y: -cosPitch },
    depth: { x: -cosPitch * sinYaw, y: -sinPitch },
    frontFacing: Math.max(0, cosPitch * cosYaw),
    faceFacing: Math.max(0, sinYaw),
    lowWallFacing: Math.max(0, sinPitch * cosYaw),
  }
}

export interface SlabPose {
  axes: SlabAxes
  /** Plot-space point the slab turns about: the middle of the cut. */
  pivot: Pt
  /** Where the pivot sits on screen. */
  centre: Pt
  /** Uniform zoom of the time and value axes. */
  scale: number
  /** The zoom at the end of the turn, when the cut is as long as the slice interval. */
  fullScale: number
  /** Half the slab's thickness as drawn. */
  halfDepth: number
}

/**
 * Screen position of a point given by its distances from the pivot along the slab's own axes:
 * `along` the time axis and `up` the value axis, both already zoomed, and `out` across the
 * thickness, positive towards the viewer before the turn.
 */
export function slabOffset(pose: SlabPose, along: number, up: number, out: number): Pt {
  const { time, value, depth } = pose.axes
  return {
    x: pose.centre.x + along * time.x + up * value.x + out * depth.x,
    y: pose.centre.y + along * time.y + up * value.y + out * depth.y,
  }
}

/** Map a plot-space point on the slab to the screen; `out` is its distance across the thickness. */
export const slabPoint = (pose: SlabPose, p: Pt, out: number): Pt =>
  slabOffset(pose, (p.x - pose.pivot.x) * pose.scale, (pose.pivot.y - p.y) * pose.scale, out)

/**
 * Affine from face coordinates (x along the value axis, y across the thickness, both px) to
 * screen, for a cut face whose middle sits `out` along the thickness axis.
 */
export function faceMatrix(pose: SlabPose, out: number): Affine {
  const { value, depth } = pose.axes
  const middle = slabOffset(pose, 0, 0, out)
  return [value.x, value.y, -depth.x, -depth.y, middle.x, middle.y]
}

export const applyAffine = (m: Affine, p: Pt): Pt => ({
  x: m[0] * p.x + m[2] * p.y + m[4],
  y: m[1] * p.x + m[3] * p.y + m[5],
})
