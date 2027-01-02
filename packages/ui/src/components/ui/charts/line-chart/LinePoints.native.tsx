import { View, type AccessibilityActionEvent, type GestureResponderEvent } from 'react-native'

import { nearestPoint } from './line-chart-model'
import type { LinePointsProps } from './LinePoints'

const STEP_ACTIONS = [{ name: 'increment' }, { name: 'decrement' }]

/**
 * The native half of LinePoints: a finger on the plot moves the active point to the nearest one,
 * and lifting it presses that point. A screen reader steps the points as an adjustable control.
 */
export function LinePoints({ chart, frame, label, activeName, onPress }: LinePointsProps) {
  const series = chart.facets[0]?.geometry.series ?? []
  const pick = ({ nativeEvent }: GestureResponderEvent) => {
    const hit = nearestPoint(series, { x: nativeEvent.locationX, y: nativeEvent.locationY })
    if (hit && hit.id !== chart.activePointId) chart.setActivePointId(hit.id)
  }
  const step = ({ nativeEvent }: AccessibilityActionEvent) => {
    chart.handleKey(nativeEvent.actionName === 'increment' ? 'ArrowRight' : 'ArrowLeft')
  }
  return (
    <View
      testID="line-chart-points"
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={activeName === null ? undefined : { text: activeName }}
      accessibilityActions={STEP_ACTIONS}
      onAccessibilityAction={step}
      onStartShouldSetResponder={() => true}
      onResponderGrant={pick}
      onResponderMove={pick}
      onResponderRelease={onPress}
      className="absolute"
      style={{ left: frame.left, top: frame.top, width: frame.plotWidth, height: frame.plotHeight }}
    />
  )
}
