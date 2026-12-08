/**
 * Sizes and shares read off the reference recording. The time windows and easing curves of the
 * turn are in timeline.ts; between them the two files hold every measured number. See NOTES.md.
 */

/** Share of the width the history pans left before the cut. Measured: 12.4%. */
export const PAN_FRACTION = 0.124

/** Share of its final thickness the slab has before it starts to turn. Measured: 0.55. */
export const THIN_SLAB = 0.55

/** Distance of the newest reading from the right edge, as a share of the width. Measured: 4.5%. */
export const EDGE_INSET = 0.045

/** Share of the slice track taken by the interval when no slice domain is given. Measured: 80%. */
export const SLICE_FILL = 0.8

/** Dot radius grows with the px gap between readings. Fitted to two measured spacings. */
export const DOT_RADIUS_BASE = 1.2
export const DOT_RADIUS_PER_GAP_PX = 0.057
export const MAX_DOT_RADIUS = 4
