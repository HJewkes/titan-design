// Every colour the turn chart paints, resolved from semantic tokens on the plane it sits on. No
// colour is added: washes come from the published rungs or a token at an alpha, and each is
// composited over the plane so a turning slab is opaque with the same appearance (ROUND-0.md 7).
import { compositeOver, contrast } from '../../theme/color-checks'
import type { ColorToken } from '../../theme/resolve-color'
import { surfaceBackground, type SurfaceLevel } from '../../theme/surface-planes'
import { getSemanticColors, type ThemeMode } from '../../theme/tokens/semantic'
import { alpha } from '../../utils/colors'
import type { ZoneKey } from './geometry/types'

/** `titan`: symmetric washes of one hue. `faithful`: the prototype's graded three tones. */
export type ZoneTone = 'titan' | 'faithful'

/** The wash rungs' alphas (TOKENS.md section 3), for hues that publish no rungs of their own. */
const MUTED = 0.3
const STRONG = 0.5
/** Text at this contrast reads as body text (WCAG AA). */
const TEXT_CONTRAST = 4.5

export interface SeriesPaint {
  zones: Record<ZoneKey, string>
  edge: string
  line: string
  /** Fill inside a ring drawn for a reading outside its interval. */
  ringFill: string
  markerRing: string
  markerCore: string
  name: string
}

export interface TurnPalette {
  plane: string
  series: SeriesPaint[]
  /** The scrim's colour without its alpha; the geometry gives each surface its own shade opacity. */
  shade: string
  track: string
  tick: string
  tickStrong: string
  label: string
  labelStrong: string
}

type Semantic = ReturnType<typeof getSemanticColors>

const CATEGORICAL: ColorToken[] = [
  'dataviz-categorical-0',
  'dataviz-categorical-1',
  'dataviz-categorical-2',
  'dataviz-categorical-3',
]

interface Washes {
  hue: string
  muted: string
  strong: string
}

/** One series takes the goals page's band hue and its published rungs; several take the categorical palette. */
function washesFor(t: Semantic, index: number, count: number, color?: ColorToken): Washes {
  if (count === 1 && !color) {
    return {
      hue: t['brand-secondary'],
      muted: t['brand-secondary-muted'],
      strong: t['brand-secondary-strong'],
    }
  }
  const hue = t[color ?? CATEGORICAL[index % CATEGORICAL.length]!]
  return { hue, muted: alpha(hue, MUTED), strong: alpha(hue, STRONG) }
}

function zonesFor(w: Washes, plane: string, tone: ZoneTone): Record<ZoneKey, string> {
  const muted = compositeOver(w.muted, plane)
  const strong = compositeOver(w.strong, plane)
  if (tone === 'faithful') return { lower: w.hue, inner: strong, upper: muted }
  return { lower: muted, inner: strong, upper: muted }
}

const readable = (ink: string, plane: string, fallback: string): string =>
  contrast(ink, plane) >= TEXT_CONTRAST ? ink : fallback

function seriesPaint(
  t: Semantic,
  plane: string,
  w: Washes,
  alone: boolean,
  tone: ZoneTone
): SeriesPaint {
  const line = alone ? t['text-primary'] : w.hue
  return {
    zones: zonesFor(w, plane, tone),
    edge: w.hue,
    line,
    ringFill: plane,
    markerRing: w.hue,
    markerCore: t['text-primary'],
    name: readable(w.hue, plane, t['text-primary']),
  }
}

export interface PaletteInput {
  mode: ThemeMode
  level: SurfaceLevel
  colors: (ColorToken | undefined)[]
  tone: ZoneTone
}

/** Literal colours for one theme mode and plane. Resolved at render, never at import. */
export function turnPalette({ mode, level, colors, tone }: PaletteInput): TurnPalette {
  const t = getSemanticColors(mode)
  const plane = surfaceBackground(level, mode)
  const alone = colors.length === 1
  return {
    plane,
    series: colors.map((color, i) =>
      seriesPaint(t, plane, washesFor(t, i, colors.length, color), alone, tone)
    ),
    shade: t['scrim-default'].replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/, 'rgb($1,$2,$3)'),
    track: compositeOver(t['border-prominent'], plane),
    tick: t['text-tertiary'],
    tickStrong: t['text-primary'],
    label: t['text-secondary'],
    labelStrong: t['text-primary'],
  }
}
