// Mounts converted pieces as a native bundle would: `.native` files first, and react-native-svg's
// own native build down to the host elements it hands the platform.
import { act, render } from '@testing-library/react'
import type { ComponentType } from 'react'
import * as icons from '../../components/icons'
import { LineChart } from '../../components/ui/charts/line-chart'
import { resolveColor } from '../../theme/resolve-color'
import * as nativeSvg from '../../utils/svg/svg'
import * as webSvg from '../../utils/svg/svg.tsx'
import { hostProps, propsOf } from './react-native-stub'

const { SvgIcon: _base, ...rest } = icons
const glyphs = Object.entries(rest).filter(
  (entry): entry is [string, ComponentType<icons.IconProps>] => typeof entry[1] === 'function'
)

/** Elements that only a browser can mount. */
function webElements(root: HTMLElement): string[] {
  return [...root.querySelectorAll('*')]
    .map((node) => node.localName)
    .filter((name) => !/^(rct|rnsvg)/.test(name))
}

const points = [1, 2, 3].map((x) => ({ id: `p${String(x)}`, x, y: x * 10 }))
const chart = {
  series: [{ id: 'a', label: 'Row', points }],
  width: 400,
  height: 200,
  xScale: 'linear' as const,
  metricLabel: 'Load',
}

beforeEach(() => hostProps.clear())

describe('icons on native', () => {
  it.each(glyphs)('%s draws only native svg elements', (_name, Glyph) => {
    const { container } = render(<Glyph title="Mark" />)
    expect(webElements(container)).toEqual([])
    expect(container.querySelector('rnsvgsvgview')).not.toBeNull()
    expect(container.querySelector('rnsvgpath, rnsvgcircle, rnsvgrect')).not.toBeNull()
  })
})

describe('LineChart on native', () => {
  it('draws only native elements, with and without an active point', () => {
    const { container, rerender } = render(<LineChart {...chart} />)
    expect(webElements(container)).toEqual([])
    rerender(<LineChart {...chart} activePointId="p2" showLegend />)
    expect(webElements(container)).toEqual([])
    expect(propsOf('line-chart-readout')).toBeDefined()
  })

  it('draws the whole line at once, in a real colour', () => {
    render(<LineChart {...chart} />)
    const line = propsOf('line-chart-path')
    expect(line.d).toMatch(/^M/)
    expect(line.strokeDasharray ?? null).toBeNull()
    expect(JSON.stringify(line.stroke)).toMatch(/#[0-9a-f]{6}/i)
  })

  it('moves the active point to a touch and presses it on release', () => {
    const onPointPress = vi.fn()
    render(<LineChart {...chart} onPointPress={onPointPress} />)
    const call = (name: string, nativeEvent: object) =>
      act(() => (propsOf('line-chart-points')[name] as (e: object) => void)({ nativeEvent }))
    call('onResponderGrant', { locationX: 0, locationY: 0 })
    call('onResponderRelease', {})
    expect(onPointPress).toHaveBeenLastCalledWith(points[0], chart.series[0])
    call('onResponderGrant', { locationX: 400, locationY: 0 })
    call('onResponderRelease', {})
    expect(onPointPress).toHaveBeenLastCalledWith(points[2], chart.series[0])
  })

  it('steps the points from a screen reader', () => {
    const onActivePointChange = vi.fn()
    render(
      <LineChart {...chart} defaultActivePointId="p1" onActivePointChange={onActivePointChange} />
    )
    const { onAccessibilityAction } = propsOf('line-chart-points') as {
      onAccessibilityAction: (e: object) => void
    }
    act(() => onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }))
    expect(onActivePointChange).toHaveBeenLastCalledWith('p2')
  })
})

describe('icon props on native', () => {
  it('falls back to the primary text colour, which native text does not pass down', () => {
    render(<icons.StarIcon />)
    expect(propsOf('RNSVGSvgView').color).toBe(resolveColor('text-primary'))
  })

  it('names a titled icon and hides an untitled one', () => {
    render(<icons.StarIcon title="Record" />)
    expect(propsOf('RNSVGSvgView')).toMatchObject({
      accessible: true,
      accessibilityRole: 'image',
      accessibilityLabel: 'Record',
    })
    render(<icons.StarIcon />)
    expect(propsOf('RNSVGSvgView')).toMatchObject({
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    })
  })
})

it('has a native half for every web svg element', () => {
  expect(Object.keys(nativeSvg).sort()).toEqual(Object.keys(webSvg).sort())
})
