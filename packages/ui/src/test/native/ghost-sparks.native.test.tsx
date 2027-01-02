// The live-set ghost charts as a native bundle mounts them, for one unit and for two.
import { render } from '@testing-library/react'
import { DualGhostSpark } from '../../components/custom/Fatigue/DualGhostSpark'
import { GhostSpark } from '../../components/custom/Fatigue/GhostSpark'
import { buildMockModel } from '../../components/custom/Fatigue/fatigue-mock'
import { definedIds, hostProps, referencedIds, webElements } from './react-native-stub'

const curves = buildMockModel(3).velocityCurves
const size = {
  width: 360,
  height: 232,
  targetTempoSeconds: [3, 1, 1, 0] as [number, number, number, number],
}

beforeEach(() => hostProps.clear())
afterEach(() => vi.restoreAllMocks())

describe('ghost sparks on native', () => {
  it.each([
    {
      name: 'two units',
      refs: 4,
      draw: () => <DualGhostSpark {...size} left={curves} right={curves} />,
    },
    {
      name: 'one unit of a pair',
      refs: 3,
      draw: () => <DualGhostSpark {...size} left={curves} right={[]} />,
    },
    { name: 'a single unit', refs: 3, draw: () => <GhostSpark {...size} curves={curves} /> },
    { name: 'a set not started', refs: 2, draw: () => <GhostSpark {...size} curves={[]} /> },
  ])('$name draws only native elements and finds every def it points at', ({ draw, refs }) => {
    const warn = vi.spyOn(console, 'warn')
    const { container } = render(draw())
    expect(webElements(container)).toEqual([])
    expect(referencedIds()).toHaveLength(refs)
    expect(definedIds()).toEqual(expect.arrayContaining(referencedIds()))
    expect(warn).not.toHaveBeenCalled()
  })

  it('centres the phase words on the band', () => {
    render(<DualGhostSpark {...size} left={curves} right={curves} />)
    const centred = hostProps
      .get('RNSVGText')
      ?.filter((text) => text.alignmentBaseline === 'central')
    expect(centred).toHaveLength(2)
  })
})
