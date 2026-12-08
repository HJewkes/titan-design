import type { Pt } from './math'
import type { Cubic } from './monotone'
import type { PathCommand, PathData } from './types'

type Mapper = (p: Pt) => Pt

const curveTo = (c: Cubic, map: Mapper): PathCommand => {
  const [a, b, end] = [map(c.c1), map(c.c2), map(c.p1)]
  return ['C', a.x, a.y, b.x, b.y, end.x, end.y]
}

const curveBack = (c: Cubic, map: Mapper): PathCommand => {
  const [a, b, end] = [map(c.c2), map(c.c1), map(c.p0)]
  return ['C', a.x, a.y, b.x, b.y, end.x, end.y]
}

/**
 * Closed region between two curves that share their x extent: out along `near` under `mapNear`,
 * back along `far` under `mapFar`. With one curve and two mappers it is a wall of the slab.
 */
export function ribbon(
  near: readonly Cubic[],
  far: readonly Cubic[],
  mapNear: Mapper,
  mapFar: Mapper
): PathData {
  const first = near[0]
  const last = far[far.length - 1]
  if (!first || !last) return []
  const start = mapNear(first.p0)
  const turn = mapFar(last.p1)
  return [
    ['M', start.x, start.y],
    ...near.map((c) => curveTo(c, mapNear)),
    ['L', turn.x, turn.y],
    ...[...far].reverse().map((c) => curveBack(c, mapFar)),
    ['Z'],
  ]
}

/** An open line along one curve. */
export function strand(curve: readonly Cubic[], map: Mapper): PathData {
  const first = curve[0]
  if (!first) return []
  const start = map(first.p0)
  return [['M', start.x, start.y], ...curve.map((c) => curveTo(c, map))]
}

const round = (v: number): string => (Math.round(v * 100) / 100).toString()

export const toSvgPath = (path: PathData): string =>
  path.map(([op, ...args]) => op + args.map(round).join(' ')).join('')
