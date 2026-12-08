export interface Pt {
  x: number
  y: number
}

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v))

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

export const lerpPt = (a: Pt, b: Pt, t: number): Pt => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
})

/** Progress of `p` through the window [from, to], clamped to [0, 1]. */
export const windowed = (p: number, from: number, to: number): number =>
  clamp01((p - from) / (to - from))

export const easeOutQuad = (t: number): number => 1 - (1 - t) ** 2

export const smoothstep = (t: number): number => t * t * (3 - 2 * t)

export const easeInPow = (t: number, power: number): number => t ** power
