// The painted ring of CircularProgress: a track, and an arc that starts at twelve o'clock.
import { Platform } from 'react-native'
import { Circle, Svg } from '../../../utils/svg'

export interface CircularProgressRingProps {
  /** Diameter of the drawing; the svg scales it to the box around it. */
  size: number
  strokeWidth: number
  /** Share of the circle the arc covers, 0 to 1. */
  share: number
  trackColor: string
  color: string
}

/** CSS transitions are web only; on native the arc moves with each new value. */
const ARC_STYLE =
  Platform.OS === 'web'
    ? { transition: 'stroke-dashoffset 300ms cubic-bezier(0.22, 1, 0.36, 1)' }
    : undefined

export function CircularProgressRing(props: CircularProgressRingProps) {
  const { size, strokeWidth, share, trackColor, color } = props
  const center = size / 2
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const ring = { cx: center, cy: center, r: radius, fill: 'none' }
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${size} ${size}`}
      style={{ position: 'absolute' }}
    >
      <Circle {...ring} stroke={trackColor} strokeWidth={strokeWidth} />
      <Circle
        {...ring}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference - share * circumference}
        transform={`rotate(-90 ${center} ${center})`}
        style={ARC_STYLE}
      />
    </Svg>
  )
}
