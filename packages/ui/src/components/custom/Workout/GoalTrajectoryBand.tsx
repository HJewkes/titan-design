/**
 * The expected band of {@link GoalTrajectoryChart}. Locked 2026-09-17: smoothed
 * edges, 28% on the centre line fading to 14% at both edges. The other fades stay
 * reachable for the Explore stories only.
 */
import { useId } from 'react'
import { G, Path, Rect, Defs, LinearGradient, Stop, ClipPath } from '../../../utils/svg'
import {
  bandColumns,
  bandPathAt,
  type BandCurve,
  type GoalTrajectoryGeometry,
} from './GoalTrajectoryChartGeometry'

export type BandFade = 'none' | 'centre-20' | 'centre-14' | 'across-20'

/** Band opacity at its centre line (and everywhere, for `none`). */
export const BAND_OPACITY = 0.28

/** Stroke width of the degenerate band's centre edge (VW-414). */
export const BAND_EDGE_WIDTH = 1.5

/** The calibrating ramp's dash and opacity (VW-433 round 1, variant B's line). */
export const DASHED_EDGE = '5 4'
export const DASHED_EDGE_OPACITY = 0.85

export const EDGE_OPACITY: Record<Exclude<BandFade, 'none'>, number> = {
  'centre-20': 0.2,
  'centre-14': 0.14,
  'across-20': 0.2,
}

interface BandLayerProps {
  geometry: GoalTrajectoryGeometry
  hue: string
  fade: BandFade
  curve: BandCurve
  /**
   * Dash the degenerate band's edge. A calibrating goal's ramp is a plan with no
   * history behind it yet (VW-433); a band with area is never dashed.
   */
  dashed?: boolean
}

function useBandIds() {
  const base = useId().replace(/[^a-zA-Z0-9]/g, '')
  return { fill: `gtc-band-fill-${base}`, clip: `gtc-band-clip-${base}` }
}

/**
 * A continuous centre-to-edge fade. One bounding-box gradient is shared by 2px
 * columns that each span the band's local extent, so the gradient's midpoint
 * follows the centre line at every x; the clip trims each column to the band.
 */
function CentreFade({ geometry, hue, fade, curve }: BandLayerProps) {
  const ids = useBandIds()
  const edge = EDGE_OPACITY[fade as Exclude<BandFade, 'none'>]
  return (
    <>
      <Defs>
        <LinearGradient id={ids.fill} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={hue} stopOpacity={edge} />
          <Stop offset="0.5" stopColor={hue} stopOpacity={BAND_OPACITY} />
          <Stop offset="1" stopColor={hue} stopOpacity={edge} />
        </LinearGradient>
        <ClipPath id={ids.clip}>
          <Path d={bandPathAt(geometry.bandSlices, 1, curve)} />
        </ClipPath>
      </Defs>
      <G data-testid="goal-trajectory-chart-band" clipPath={`url(#${ids.clip})`}>
        {bandColumns(geometry.bandSlices, curve).map((column) => (
          <Rect
            key={column.x}
            data-testid="goal-trajectory-chart-band-column"
            x={column.x}
            y={column.top}
            width={column.width}
            height={column.bottom - column.top}
            fill={`url(#${ids.fill})`}
            shapeRendering="crispEdges"
          />
        ))}
      </G>
    </>
  )
}

function AcrossFade({ geometry, hue, curve }: BandLayerProps) {
  const { fill } = useBandIds()
  return (
    <>
      <Defs>
        <LinearGradient id={fill} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={hue} stopOpacity={BAND_OPACITY} />
          <Stop offset="1" stopColor={hue} stopOpacity={EDGE_OPACITY['across-20']} />
        </LinearGradient>
      </Defs>
      <Path
        data-testid="goal-trajectory-chart-band"
        d={bandPathAt(geometry.bandSlices, 1, curve)}
        fill={`url(#${fill})`}
      />
    </>
  )
}

function Fill(props: BandLayerProps) {
  if (props.fade === 'across-20') return <AcrossFade {...props} />
  if (props.fade !== 'none') return <CentreFade {...props} />
  return (
    <Path
      data-testid="goal-trajectory-chart-band"
      d={props.geometry.bandPath}
      fill={props.hue}
      fillOpacity={BAND_OPACITY}
    />
  )
}

/**
 * The band's centre line at full hue, drawn INSTEAD of the fill. A degenerate band
 * has no area, so 28% of it is 28% of nothing, and the gradient painter still emits
 * a column every 2px across the plot for nothing. A minimum FILL thickness was
 * rejected: 2px of a centre-to-edge gradient shows only its 14% edge stops, which
 * is not legible from across the room, and it would lie about the band's width.
 */
function BandEdge({ geometry, hue, dashed }: BandLayerProps) {
  return (
    <Path
      data-testid="goal-trajectory-chart-band-edge"
      d={geometry.bandEdgePath}
      fill="none"
      stroke={hue}
      strokeWidth={BAND_EDGE_WIDTH}
      strokeLinecap="round"
      {...(dashed ? { strokeDasharray: DASHED_EDGE, strokeOpacity: DASHED_EDGE_OPACITY } : {})}
    />
  )
}

export function BandLayer(props: BandLayerProps) {
  if (!props.geometry.hasBand) return null
  if (props.geometry.bandIsDegenerate) return <BandEdge {...props} />
  return <Fill {...props} />
}
