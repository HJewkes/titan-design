/**
 * The svg elements titan draws with, one name for both platforms. This is the web half: each
 * name is the DOM element itself, so the page is what a lowercase tag would give and web
 * consumers need no extra package. Metro picks `svg.native.tsx` instead, which draws the same
 * names with react-native-svg.
 *
 * Add an element here only together with its native half; `web-only-graph.test.ts` compares the two.
 */
export const Svg = 'svg'
export const G = 'g'
export const Path = 'path'
export const Circle = 'circle'
export const Ellipse = 'ellipse'
export const Rect = 'rect'
export const Line = 'line'
export const Polygon = 'polygon'
export const Mask = 'mask'
export const Defs = 'defs'
export const LinearGradient = 'linearGradient'
export const Stop = 'stop'
export const ClipPath = 'clipPath'
export const Pattern = 'pattern'
export const Filter = 'filter'
export const FeDropShadow = 'feDropShadow'
export const FeGaussianBlur = 'feGaussianBlur'
/** Words inside an `Svg`. Named apart from react-native's `Text`, which cannot go there. */
export const SvgText = 'text'
/** The accessible name inside an `Svg`. Native has no such element: there the label is on `Svg`. */
export const Title = 'title'
