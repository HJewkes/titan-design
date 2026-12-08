import { easeInPow, easeOutQuad, smoothstep, windowed } from './math'
import { sampledEase } from './monotone'

/**
 * The history-to-slice turn as tracks over one progress value. Windows are fractions of the whole
 * turn and were measured from the reference recording (1.94 s end to end); see NOTES.md.
 */
export const TURN_DURATION_MS = 1940

/** Critically damped spring rate (1/s) for the period zoom; fitted to the measured 0.3 to 0.36 s ease-out. */
export const ZOOM_SPRING_RATE = 22

const RETRACT = [0.036, 0.535] as const
const PAN = [0, 0.535] as const
const SHIFT_X = [0.535, 0.856] as const
const SHIFT_Y = [0.55, 0.871] as const
const ROTATE = [0.5515, 0.912] as const
const ZOOM = [0.586, 0.947] as const
const TAIL_FADE = [0.545, 0.62] as const
const HALO_FADE = [0.5, 0.56] as const
const BODY_FAR_FADE = [0.73, 0.8] as const
const BODY_NEAR_FADE = [0.765, 0.812] as const
const COLLAPSE = [0.7, 0.94] as const
const FINISH = [0.948, 1] as const
/**
 * Not from the recording, which has one band. Several bands are see-through while they lie flat,
 * so that an overlap can be read, and turn solid as the turn starts: solid slabs, the nearer
 * covering the farther, read as objects, where see-through ones turn to mud.
 */
const SOLIDIFY = [0.5515, 0.62] as const
const LAST_LABEL_FADE = 0.565
const LABEL_FADE_LENGTH = 0.035

/**
 * Share of the period zoom over which the outgoing span's tick labels fade out, and after which
 * the incoming span's fade in. Measured: old labels gone in the first frames, new ones last.
 */
export const ZOOM_LABELS_OUT = 0.3
export const ZOOM_LABELS_IN = 0.7

const QUARTER_TURN = Math.PI / 2
/** The yaw trails the pitch: measured at about 0.84 of it until late in the turn. */
const YAW_LAG = 0.84

/** Pitch progress sampled from the recording: (window progress, angle / 90°). */
const pitchEase = sampledEase([
  [0, 0],
  [0.096, 0.13],
  [0.143, 0.21],
  [0.19, 0.3],
  [0.286, 0.511],
  [0.333, 0.599],
  [0.381, 0.679],
  [0.429, 0.756],
  [0.476, 0.809],
  [0.571, 0.903],
  [0.619, 0.931],
  [0.667, 0.954],
  [0.714, 0.97],
  [0.81, 0.99],
  [0.905, 0.998],
  [1, 1],
])

/** Zoom progress sampled from the recording: (window progress, share of the full zoom). */
const zoomEase = sampledEase([
  [0, 0],
  [0.047, 0.02],
  [0.094, 0.042],
  [0.19, 0.125],
  [0.237, 0.176],
  [0.286, 0.241],
  [0.333, 0.316],
  [0.38, 0.381],
  [0.476, 0.543],
  [0.571, 0.632],
  [0.619, 0.7],
  [0.714, 0.819],
  [0.809, 0.917],
  [0.904, 0.98],
  [1, 1],
])

export interface TurnTracks {
  /** Line retraction, oldest to newest. */
  retract: number
  /** Leftward pan of the history content. */
  pan: number
  /** Travel of the cut face from its place in the chart to the slice bar, per screen axis. */
  shiftX: number
  shiftY: number
  /** Tilt of the chart back about its time axis, radians. */
  pitch: number
  /** Swing of the chart about the vertical, radians. */
  yaw: number
  /** Share of the zoom from chart scale to slice scale. */
  zoom: number
  tailFade: number
  haloFade: number
  bodyFarFade: number
  bodyNearFade: number
  /** Collapse of the component's height. */
  collapse: number
  /** Rounding of the bar ends, track caps, marker growth and slice labels. */
  finish: number
  /** 0 while several overlapping bands are see-through, 1 once they are solid. */
  solid: number
}

export function turnTracks(p: number): TurnTracks {
  const turned = pitchEase(windowed(p, ...ROTATE))
  return {
    retract: windowed(p, ...RETRACT),
    pan: easeInPow(windowed(p, ...PAN), 1.6),
    shiftX: easeOutQuad(windowed(p, ...SHIFT_X)),
    shiftY: easeOutQuad(windowed(p, ...SHIFT_Y)),
    pitch: QUARTER_TURN * turned,
    yaw: QUARTER_TURN * turned * (YAW_LAG + (1 - YAW_LAG) * turned ** 6),
    zoom: zoomEase(windowed(p, ...ZOOM)),
    tailFade: windowed(p, ...TAIL_FADE),
    haloFade: windowed(p, ...HALO_FADE),
    bodyFarFade: windowed(p, ...BODY_FAR_FADE),
    bodyNearFade: windowed(p, ...BODY_NEAR_FADE),
    collapse: smoothstep(windowed(p, ...COLLAPSE)),
    finish: smoothstep(windowed(p, ...FINISH)),
    solid: smoothstep(windowed(p, ...SOLIDIFY)),
  }
}

/**
 * Earliest a tick label may start to fade. The measured stagger (fitted to 5 and 10 labels) would
 * start a fuller axis's oldest labels before the turn does, leaving them invisible at rest; with
 * more than about ten labels the step shrinks instead. Not measured: the recording has at most ten.
 */
const FIRST_LABEL_FADE = 0.08

/**
 * Opacity of tick label `index` of `count` (0 is the oldest). They fade oldest first and the last
 * goes just after the cut; a fuller axis starts earlier (measured with 5 and with 10 labels).
 */
export function tickFade(p: number, index: number, count: number): number {
  const measured = Math.min(0.06, Math.max(0.02, 0.013 + 0.004 * count))
  const step =
    count > 1 ? Math.min(measured, (LAST_LABEL_FADE - FIRST_LABEL_FADE) / (count - 1)) : measured
  const start = LAST_LABEL_FADE - (count - 1 - index) * step
  return 1 - windowed(p, start, start + LABEL_FADE_LENGTH)
}
