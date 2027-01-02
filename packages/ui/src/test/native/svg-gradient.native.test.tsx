// A gradient stop must mean the same on native as on the web: colour alpha times stop opacity.
import { render } from '@testing-library/react'
import { Defs, LinearGradient, Stop, Svg } from '../../utils/svg'
import { hostProps } from './react-native-stub'

function stopAlpha(stopColor: string, stopOpacity?: string | number): number {
  hostProps.clear()
  render(
    <Svg>
      <Defs>
        <LinearGradient id="fade">
          <Stop offset="0" stopColor={stopColor} stopOpacity={stopOpacity} />
        </LinearGradient>
      </Defs>
    </Svg>
  )
  const gradient = hostProps.get('RNSVGLinearGradient')?.[0].gradient as number[]
  return (gradient[1] >>> 24) / 255
}

describe('a gradient stop on native', () => {
  it.each([
    { stopColor: 'rgba(0, 0, 0, 0.5)', stopOpacity: 0.44, alpha: 0.22 },
    { stopColor: 'rgba(0, 0, 0, 0.5)', stopOpacity: undefined, alpha: 0.5 },
    { stopColor: 'rgba(0, 0, 0, 0.5)', stopOpacity: '50%', alpha: 0.25 },
    { stopColor: 'rgba(0, 0, 0, 0.5)', stopOpacity: 2, alpha: 0.5 },
    { stopColor: '#ff0000', stopOpacity: 0.3, alpha: 0.3 },
    { stopColor: '#ff0000', stopOpacity: 0, alpha: 0 },
  ])('draws $stopColor at opacity $stopOpacity as $alpha', ({ stopColor, stopOpacity, alpha }) => {
    expect(stopAlpha(stopColor, stopOpacity)).toBeCloseTo(alpha, 2)
  })
})
