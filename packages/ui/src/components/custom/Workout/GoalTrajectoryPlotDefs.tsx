/** The plot's svg defs: the line's drop shadow, the plane's two inner shadows and its clip. */
import { useId } from 'react'
import {
  ClipPath,
  Defs,
  FeDropShadow,
  Filter,
  LinearGradient,
  Rect,
  Stop,
} from '../../../utils/svg'
import type { GoalTrajectoryGeometry } from './GoalTrajectoryChartGeometry'
import { PLANE_RADIUS, type TrajectoryPalette } from './goalTrajectoryPlotTokens'

/** The locked depth recipe (2026-09-17): line shadow "1a" and the plane's inner shadows. */
export const DEPTH = {
  lineShadow: { dy: 2, blur: 3, opacity: 0.45 },
  topInner: { opacity: 0.22, spread: 0.12 },
  leftInner: { opacity: 0.16 },
} as const

export type PlaneBox = GoalTrajectoryGeometry['plane']

export function planeBox(plane: PlaneBox): PlaneBox {
  return { x: plane.x, y: plane.y, width: plane.width, height: plane.height }
}

export interface DefIds {
  shadow: string
  top: string
  left: string
  clip: string
}

export function useDefIds(): DefIds {
  const base = useId().replace(/[^a-zA-Z0-9]/g, '')
  return {
    shadow: `gtc-shadow-${base}`,
    top: `gtc-top-${base}`,
    left: `gtc-left-${base}`,
    clip: `gtc-clip-${base}`,
  }
}

export function PlotDefs({
  ids,
  geometry,
  palette,
  leftShadowSpread,
}: {
  ids: DefIds
  geometry: GoalTrajectoryGeometry
  palette: TrajectoryPalette
  leftShadowSpread: number
}) {
  const { plane } = geometry
  const { lineShadow, topInner, leftInner } = DEPTH
  return (
    <Defs>
      <Filter id={ids.shadow} x="-5%" y="-40%" width="110%" height="180%">
        <FeDropShadow
          dx={0}
          dy={lineShadow.dy}
          stdDeviation={lineShadow.blur}
          floodColor={palette.shade}
          floodOpacity={lineShadow.opacity * palette.shadeScale}
        />
      </Filter>
      <LinearGradient id={ids.top} x1="0" y1="0" x2="0" y2="1">
        <Stop
          offset="0"
          stopColor={palette.shade}
          stopOpacity={topInner.opacity * palette.shadeScale}
        />
        <Stop offset={topInner.spread} stopColor={palette.shade} stopOpacity={0} />
      </LinearGradient>
      <LinearGradient id={ids.left} x1="0" y1="0" x2="1" y2="0">
        <Stop
          offset="0"
          stopColor={palette.shade}
          stopOpacity={leftInner.opacity * palette.shadeScale}
        />
        <Stop offset={leftShadowSpread} stopColor={palette.shade} stopOpacity={0} />
      </LinearGradient>
      <ClipPath id={ids.clip}>
        <Rect {...planeBox(plane)} rx={PLANE_RADIUS} />
      </ClipPath>
    </Defs>
  )
}
