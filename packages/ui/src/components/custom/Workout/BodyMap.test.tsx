import { describe, it, expect, vi, afterEach } from 'vitest'
import { Animated } from 'react-native'
import { stubReducedMotion } from '../../../test/reduced-motion-stub'
import { render, screen, fireEvent } from '@testing-library/react'
import { axe } from 'jest-axe'
import { BodyMap, type BodyMapData } from './BodyMap'
import { MuscleGroup } from './muscleTaxonomy'
import { getSemanticColors } from '../../../theme/tokens/semantic'
import { alpha } from '../../../utils/colors'
import { Surface } from '../../ui/surface'

// Light brand-primary equals dark, so light is swapped for another token to prove the mode is read.
vi.mock('../../../theme/tokens/semantic', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../theme/tokens/semantic')>()
  const light = actual.getSemanticColors('light')
  const probeLight = { ...light, 'brand-primary': light['status-info'] }
  return {
    ...actual,
    getSemanticColors: (mode: 'dark' | 'light') =>
      mode === 'light' ? probeLight : actual.getSemanticColors(mode),
  }
})

const data: BodyMapData[] = [
  { muscleGroup: MuscleGroup.CHEST, intensity: 0.7, volumeStatus: 'target', weeklySets: 12 },
  { muscleGroup: MuscleGroup.LATS, intensity: 0.4, volumeStatus: 'behind', weeklySets: 6 },
  { muscleGroup: MuscleGroup.QUADS, intensity: 0.9, volumeStatus: 'over', weeklySets: 20 },
]

// React warns once per prop name per file, so this must stay the first render in the file:
// an earlier render would swallow the warning and the assertion would pass vacuously.
describe('BodyMap console errors', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('logs no unknown event handler or responder prop errors when rendered with data', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<BodyMap data={data} view="front" onMusclePress={vi.fn()} />)
    const messages = errors.mock.calls.map((call) => call.map(String).join(' '))
    expect(
      messages.filter((m) => /Unknown event handler|onResponder|ShouldSetResponder/.test(m))
    ).toEqual([])
  })
})

describe('BodyMap', () => {
  describe('rendering', () => {
    it('renders the container, SVG, and view toggle', () => {
      render(<BodyMap data={data} view="front" />)
      expect(screen.getByTestId('body-map')).toBeInTheDocument()
      expect(screen.getByTestId('body-map-svg')).toBeInTheDocument()
      expect(screen.getByTestId('body-map-view-toggle')).toBeInTheDocument()
    })

    it('draws the figure and legend without the view buttons when they are turned off', () => {
      render(<BodyMap data={data} view="front" showViewToggle={false} />)
      expect(screen.queryByTestId('body-map-view-toggle')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /show (front|back) view/i })).toBeNull()
      expect(screen.getByTestId('body-map-svg')).toBeInTheDocument()
      expect(screen.getByTestId('body-map-legend')).toBeInTheDocument()
    })

    it('draws only the figure for an empty face when its text is turned off', () => {
      render(<BodyMap data={[]} view="back" showEmptyText={false} />)
      expect(screen.getByTestId('body-map-svg')).toBeInTheDocument()
      expect(screen.queryByText('No training data')).not.toBeInTheDocument()
      expect(screen.queryByTestId('body-map-legend')).not.toBeInTheDocument()
    })

    it('draws only the figure when its legend is turned off', () => {
      render(<BodyMap data={data} view="front" showLegend={false} />)
      expect(screen.getByTestId('body-map-svg')).toBeInTheDocument()
      expect(screen.queryByTestId('body-map-legend')).not.toBeInTheDocument()
      expect(screen.queryByText('No training data')).not.toBeInTheDocument()
    })

    it('renders the SVG body for both front and back views', () => {
      const { rerender, container } = render(<BodyMap data={data} view="front" />)
      expect(container.querySelector('svg')).toBeInTheDocument()
      rerender(<BodyMap data={data} view="back" />)
      expect(container.querySelector('svg')).toBeInTheDocument()
    })

    it('renders one legend button per muscle in detailed mode', () => {
      render(<BodyMap data={data} view="front" mode="detailed" />)
      expect(screen.getByTestId('body-map-muscle-chest')).toBeInTheDocument()
      expect(screen.getByTestId('body-map-muscle-lats')).toBeInTheDocument()
      expect(screen.getByTestId('body-map-muscle-quads')).toBeInTheDocument()
    })

    it('aggregates muscles into simple groups in simple mode', () => {
      render(<BodyMap data={data} view="front" mode="simple" />)
      // chest -> chest, lats -> back, quads -> legs
      expect(screen.getByTestId('body-map-muscle-chest')).toBeInTheDocument()
      expect(screen.getByTestId('body-map-muscle-back')).toBeInTheDocument()
      expect(screen.getByTestId('body-map-muscle-legs')).toBeInTheDocument()
      expect(screen.queryByTestId('body-map-muscle-lats')).not.toBeInTheDocument()
    })

    it('renders an empty hint when there is no data', () => {
      render(<BodyMap data={[]} view="front" />)
      expect(screen.getByTestId('body-map-empty')).toBeInTheDocument()
      expect(screen.queryByTestId('body-map-legend')).not.toBeInTheDocument()
    })
  })

  describe('interaction', () => {
    it('calls onMusclePress with the tapped muscle group', () => {
      const onMusclePress = vi.fn()
      render(<BodyMap data={data} view="front" onMusclePress={onMusclePress} />)
      fireEvent.click(screen.getByTestId('body-map-muscle-chest'))
      expect(onMusclePress).toHaveBeenCalledWith(MuscleGroup.CHEST)
    })

    it('calls onMusclePress with the muscle behind a tapped figure path', () => {
      const onMusclePress = vi.fn()
      const { container } = render(
        <BodyMap data={data} view="front" onMusclePress={onMusclePress} />
      )
      fireEvent.click(container.querySelector('[id="chest"]') as Element)
      expect(onMusclePress).toHaveBeenCalledWith(MuscleGroup.CHEST)
    })

    it('reports a representative detailed muscle from a simple group tap', () => {
      const onMusclePress = vi.fn()
      render(<BodyMap data={data} view="front" mode="simple" onMusclePress={onMusclePress} />)
      fireEvent.click(screen.getByTestId('body-map-muscle-back'))
      expect(onMusclePress).toHaveBeenCalledWith(MuscleGroup.LATS)
    })

    it('calls onViewChange from the front/back toggle', () => {
      const onViewChange = vi.fn()
      render(<BodyMap data={data} view="front" onViewChange={onViewChange} />)
      fireEvent.click(screen.getByTestId('body-map-toggle-back'))
      expect(onViewChange).toHaveBeenCalledWith('back')
      fireEvent.click(screen.getByTestId('body-map-toggle-front'))
      expect(onViewChange).toHaveBeenCalledWith('front')
    })
  })

  describe('highlighted muscle', () => {
    it('marks the highlighted muscle button as pressed', () => {
      render(<BodyMap data={data} view="front" highlightedMuscle={MuscleGroup.CHEST} />)
      expect(screen.getByTestId('body-map-muscle-chest')).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByTestId('body-map-muscle-lats')).toHaveAttribute('aria-pressed', 'false')
    })

    it('applies an edge glow when a muscle is highlighted', () => {
      render(<BodyMap data={data} view="front" highlightedMuscle={MuscleGroup.QUADS} />)
      const svg = screen.getByTestId('body-map-svg')
      expect(svg.getAttribute('style') ?? '').toContain('box-shadow')
    })
  })

  describe('legend dots', () => {
    it('draws a no-verdict muscle as a ring and a verdict muscle as a solid dot', () => {
      const withNoVerdict: BodyMapData[] = [
        ...data,
        {
          muscleGroup: MuscleGroup.BICEPS,
          intensity: 0.3,
          volumeStatus: 'noverdict',
          weeklySets: 4,
        },
      ]
      render(<BodyMap data={withNoVerdict} view="front" mode="detailed" />)

      const ring = screen.getByTestId('body-map-muscle-dot-biceps')
      const solid = screen.getByTestId('body-map-muscle-dot-chest')

      expect(ring).toHaveStyle({ borderTopWidth: '1.5px' })
      expect(ring.getAttribute('style')).not.toContain('background-color')
      expect(solid.getAttribute('style')).toContain('background-color')
      expect(solid.getAttribute('style')).not.toContain('border-top-width')
    })
  })

  describe('size variants', () => {
    it('renders identical figure geometry for size unset and size="phone"', () => {
      const { unmount } = render(<BodyMap data={data} view="front" />)
      const defaultStyle = screen.getByTestId('body-map-svg').getAttribute('style')
      expect(defaultStyle).toContain('width: 160px')
      unmount()

      render(<BodyMap data={data} view="front" size="phone" />)
      const phoneStyle = screen.getByTestId('body-map-svg').getAttribute('style')
      expect(phoneStyle).toBe(defaultStyle)
    })

    it('renders a larger figure and type ramp for size="wall"', () => {
      render(<BodyMap data={data} view="front" size="wall" />)
      expect(screen.getByTestId('body-map-svg').getAttribute('style')).toContain('width: 480px')
      expect(screen.getByTestId('body-map-muscle-dot-chest').getAttribute('style')).toContain(
        'width: 14px'
      )
    })
  })

  describe('accessibility', () => {
    it('labels each muscle button with name, status, and weekly sets', () => {
      render(<BodyMap data={data} view="front" />)
      expect(screen.getByLabelText('Chest, target met, 12 sets this week')).toBeInTheDocument()
      expect(screen.getByLabelText('Lats, behind plan, 6 sets this week')).toBeInTheDocument()
    })

    it('labels the view toggle buttons', () => {
      render(<BodyMap data={data} view="front" onViewChange={vi.fn()} />)
      expect(screen.getByLabelText('Show front view')).toBeInTheDocument()
      expect(screen.getByLabelText('Show back view')).toBeInTheDocument()
    })

    it('has no accessibility violations with data', async () => {
      const { container } = render(
        <BodyMap
          data={data}
          view="front"
          onViewChange={vi.fn()}
          onMusclePress={vi.fn()}
          highlightedMuscle={MuscleGroup.CHEST}
        />
      )
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('has no accessibility violations when empty', async () => {
      const { container } = render(<BodyMap data={[]} view="back" />)
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })
  })

  describe('slug collision severity', () => {
    // LATS and UPPER_BACK both map to the `upper-back` SVG slug (MUSCLE_TO_SVG_SLUGS).
    const colors = getSemanticColors('dark')

    it('paints a shared slug with its more severe status (approaching beats target)', () => {
      const collisionData: BodyMapData[] = [
        { muscleGroup: MuscleGroup.LATS, intensity: 0.6, volumeStatus: 'target', weeklySets: 12 },
        {
          muscleGroup: MuscleGroup.UPPER_BACK,
          intensity: 0.9,
          volumeStatus: 'approaching',
          weeklySets: 14,
        },
      ]
      const { container } = render(<BodyMap data={collisionData} view="back" />)
      const slug = container.querySelector('[id="upper-back"]')
      expect(slug).toHaveAttribute('fill', colors['dataviz-diverging-3'])
    })

    it('paints a shared slug as over when over outranks both target and approaching', () => {
      // FRONT_DELTS, SIDE_DELTS, REAR_DELTS all map to the `deltoids` slug.
      const collisionData: BodyMapData[] = [
        {
          muscleGroup: MuscleGroup.FRONT_DELTS,
          intensity: 0.5,
          volumeStatus: 'target',
          weeklySets: 6,
        },
        {
          muscleGroup: MuscleGroup.SIDE_DELTS,
          intensity: 0.9,
          volumeStatus: 'approaching',
          weeklySets: 14,
        },
        {
          muscleGroup: MuscleGroup.REAR_DELTS,
          intensity: 1.0,
          volumeStatus: 'over',
          weeklySets: 22,
        },
      ]
      const { container } = render(<BodyMap data={collisionData} view="front" />)
      const slug = container.querySelector('[id="deltoids"]')
      expect(slug).toHaveAttribute('fill', colors['dataviz-diverging-4'])
    })
  })
})

describe('BodyMap on a light surface', () => {
  const light = getSemanticColors('light')

  function renderLight() {
    return render(
      <Surface theme="light">
        <BodyMap data={data} view="front" highlightedMuscle={MuscleGroup.CHEST} />
      </Surface>
    )
  }

  it('outlines the figure with the light hairline-subtle token', () => {
    const { container } = renderLight()
    const outline = container.querySelector('path:not([id])')
    expect(outline).toHaveAttribute('stroke', alpha(light['hairline-subtle'], 0.12))
  })

  it('borders the active toggle and the highlighted muscle with the light brand-primary', () => {
    expect(light['brand-primary']).not.toBe(getSemanticColors('dark')['brand-primary'])
    renderLight()
    const brand = light['brand-primary']
    expect(screen.getByTestId('body-map-toggle-front')).toHaveStyle({ borderTopColor: brand })
    expect(screen.getByTestId(`body-map-muscle-${MuscleGroup.CHEST}`)).toHaveStyle({
      borderTopColor: brand,
    })
  })
})

describe('BodyMap reduced motion', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  // Catches: dropping the usePrefersReducedMotion guard, so the 250 ms timing always runs.
  it('starts no timing animation when reduced motion is preferred', () => {
    stubReducedMotion(true)
    const timing = vi.spyOn(Animated, 'timing')
    const { rerender } = render(<BodyMap data={data} view="front" />)
    rerender(<BodyMap data={data} view="front" highlightedMuscle={MuscleGroup.CHEST} />)
    expect(timing).not.toHaveBeenCalled()
  })

  // Catches: the guard being inverted or hard-wired on, which would drop the default animation.
  it('still runs the 250 ms timing animation when reduced motion is not preferred', () => {
    stubReducedMotion(false)
    const timing = vi.spyOn(Animated, 'timing')
    const { rerender } = render(<BodyMap data={data} view="front" />)
    rerender(<BodyMap data={data} view="front" highlightedMuscle={MuscleGroup.CHEST} />)
    expect(timing).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ duration: 250 })
    )
  })
})
