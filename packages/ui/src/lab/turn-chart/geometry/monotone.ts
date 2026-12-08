import type { Pt } from './math'

/** One cubic Bézier segment. In a monotone-x curve, x is linear in the parameter. */
export interface Cubic {
  p0: Pt
  c1: Pt
  c2: Pt
  p1: Pt
}

/** Fritsch–Carlson tangents: the interpolant never overshoots its data. */
export function monotoneTangents(xs: readonly number[], ys: readonly number[]): number[] {
  const n = xs.length
  if (n < 2) return new Array<number>(n).fill(0)
  const slopes = xs.slice(1).map((x, i) => (ys[i + 1]! - ys[i]!) / (x - xs[i]!))
  const tangents = [slopes[0]!]
  for (let i = 1; i < n - 1; i++) tangents.push(interiorTangent(slopes[i - 1]!, slopes[i]!, xs, i))
  tangents.push(slopes[n - 2]!)
  return tangents
}

function interiorTangent(before: number, after: number, xs: readonly number[], i: number): number {
  if (before * after <= 0) return 0
  const hBefore = xs[i]! - xs[i - 1]!
  const hAfter = xs[i + 1]! - xs[i]!
  const wBefore = 2 * hAfter + hBefore
  const wAfter = hAfter + 2 * hBefore
  return (wBefore + wAfter) / (wBefore / before + wAfter / after)
}

export function monotoneCubics(xs: readonly number[], ys: readonly number[]): Cubic[] {
  const tangents = monotoneTangents(xs, ys)
  return xs.slice(1).map((x1, i) => {
    const x0 = xs[i]!
    const third = (x1 - x0) / 3
    return {
      p0: { x: x0, y: ys[i]! },
      c1: { x: x0 + third, y: ys[i]! + tangents[i]! * third },
      c2: { x: x1 - third, y: ys[i + 1]! - tangents[i + 1]! * third },
      p1: { x: x1, y: ys[i + 1]! },
    }
  })
}

const mix = (a: Pt, b: Pt, t: number): Pt => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
})

/** De Casteljau split at parameter `t`. */
export function splitCubic(c: Cubic, t: number): [Cubic, Cubic] {
  const a = mix(c.p0, c.c1, t)
  const b = mix(c.c1, c.c2, t)
  const d = mix(c.c2, c.p1, t)
  const ab = mix(a, b, t)
  const bd = mix(b, d, t)
  const mid = mix(ab, bd, t)
  return [
    { p0: c.p0, c1: a, c2: ab, p1: mid },
    { p0: mid, c1: bd, c2: d, p1: c.p1 },
  ]
}

const flat = (from: Pt, to: Pt): Cubic => ({
  p0: from,
  c1: mix(from, to, 1 / 3),
  c2: mix(from, to, 2 / 3),
  p1: to,
})

/**
 * Split a monotone-x curve at `x`. Beyond either end the curve continues level, so both halves
 * always meet at `x` exactly.
 */
export function splitCurveAtX(
  curve: readonly Cubic[],
  x: number
): { before: Cubic[]; after: Cubic[]; at: Pt } {
  const first = curve[0]
  const last = curve[curve.length - 1]
  if (!first || !last) return { before: [], after: [], at: { x, y: 0 } }
  if (x <= first.p0.x) return splitOutside(curve, { x, y: first.p0.y }, 'left')
  if (x >= last.p1.x) return splitOutside(curve, { x, y: last.p1.y }, 'right')
  const index = curve.findIndex((c) => x < c.p1.x)
  const hit = curve[index]!
  const [head, tail] = splitCubic(hit, (x - hit.p0.x) / (hit.p1.x - hit.p0.x))
  return {
    before: [...curve.slice(0, index), head],
    after: [tail, ...curve.slice(index + 1)],
    at: head.p1,
  }
}

function splitOutside(curve: readonly Cubic[], at: Pt, side: 'left' | 'right') {
  if (side === 'left') return { before: [], after: [flat(at, curve[0]!.p0), ...curve], at }
  return { before: [...curve, flat(curve[curve.length - 1]!.p1, at)], after: [], at }
}

/** Value of the monotone interpolant at `x`, held level outside the data. */
export function evalMonotone(xs: readonly number[], ys: readonly number[], x: number): number {
  const n = xs.length
  if (n === 0) return 0
  if (x <= xs[0]!) return ys[0]!
  if (x >= xs[n - 1]!) return ys[n - 1]!
  const tangents = monotoneTangents(xs, ys)
  const i = Math.max(0, xs.findIndex((v) => x < v) - 1)
  const h = xs[i + 1]! - xs[i]!
  const t = (x - xs[i]!) / h
  const t2 = t * t
  const t3 = t2 * t
  return (
    (2 * t3 - 3 * t2 + 1) * ys[i]! +
    (t3 - 2 * t2 + t) * h * tangents[i]! +
    (-2 * t3 + 3 * t2) * ys[i + 1]! +
    (t3 - t2) * h * tangents[i + 1]!
  )
}

/** An easing curve through measured (progress, value) samples. */
export function sampledEase(
  samples: readonly (readonly [number, number])[]
): (t: number) => number {
  const xs = samples.map((s) => s[0])
  const ys = samples.map((s) => s[1])
  return (t) => evalMonotone(xs, ys, t)
}
