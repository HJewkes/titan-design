import { describe, expect, it } from 'vitest'
import { compositeOver, contrast, toOklab } from './color-checks'
import { PLANES } from './nontext-contrast/pairs'
import { getSemanticColors, semanticColorsDark, semanticColorsLight } from './tokens/semantic'

/**
 * Status and brand roles publish three wash rungs. They exist so a component can
 * express a weight ramp without hand-mixing alpha: MesoProgressBar's segment
 * track collapsed to one weight in three hues when only `-subtle` was available.
 *
 * A rung that drifts out of order silently flattens every consumer, and the
 * consumer's own test cannot catch it — under the RNW vitest alias the rendered
 * value is a `var(...)` reference, not an rgba triplet.
 */
const WASH_ROLES = [
  'brand-primary',
  'brand-secondary',
  'status-success',
  'status-error',
  'status-error-vivid',
  'status-warning',
  'status-info',
] as const

const RUNGS = ['subtle', 'muted', 'strong'] as const

function alphaOf(value: string): number {
  const parts = value.match(/rgba?\(([^)]+)\)/)?.[1].split(',')
  if (!parts) return 1 // a solid ramp pin is fully opaque
  return parts.length === 4 ? Number(parts[3].trim()) : 1
}

describe('wash ladder', () => {
  for (const [mode, palette] of [
    ['dark', semanticColorsDark],
    ['light', semanticColorsLight],
  ] as const) {
    describe(mode, () => {
      for (const role of WASH_ROLES) {
        it(`${role} publishes all three rungs`, () => {
          for (const rung of RUNGS) {
            expect(palette, `${role}-${rung} is missing`).toHaveProperty(`${role}-${rung}`)
          }
        })
      }
    })
  }

  // Light mode's `-subtle` is still a solid ramp tint rather than a wash, so its
  // ladder is not comparable yet. AW-121 owns bringing light onto this model.
  for (const role of WASH_ROLES) {
    it(`${role} rungs ascend in weight (dark)`, () => {
      const [subtle, muted, strong] = RUNGS.map((r) =>
        alphaOf(semanticColorsDark[`${role}-${r}` as keyof typeof semanticColorsDark] as string)
      )
      expect(muted, `${role}-muted must outweigh -subtle`).toBeGreaterThan(subtle)
      expect(strong, `${role}-strong must outweigh -muted`).toBeGreaterThan(muted)
    })
  }
})

/**
 * Alpha alone cannot order the light rungs: light mixes solid ramp tints with washes, and
 * TD-1206 found a vivid cyan[200] muted outshining a grey wash of cyan[600] as strong. So
 * each rung is painted on every plane it can sit on and compared as the eye reads it:
 * distance from the plane (contrast) and colourfulness (OKLCH chroma).
 */
function weightOn(value: string, plane: string) {
  const painted = compositeOver(value, plane)
  const [, a, b] = toOklab(painted)
  return { contrast: contrast(painted, plane), chroma: Math.hypot(a, b) }
}

describe('wash ladder: muted reads weaker than strong on every plane', () => {
  for (const mode of ['dark', 'light'] as const) {
    const colors = getSemanticColors(mode) as Record<string, string>
    for (const role of WASH_ROLES) {
      it(`${mode}: ${role}`, () => {
        for (const planeToken of PLANES) {
          const plane = compositeOver(colors[planeToken], '#000000')
          const muted = weightOn(colors[`${role}-muted`], plane)
          const strong = weightOn(colors[`${role}-strong`], plane)
          const where = `${role} on ${planeToken}`
          expect(muted.contrast, `${where}: muted contrast`).toBeLessThan(strong.contrast)
          expect(muted.chroma, `${where}: muted chroma`).toBeLessThan(strong.chroma)
        }
      })
    }
  }
})
