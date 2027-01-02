import { describe, expect, it } from 'vitest'
import fc from 'fast-check'

import { fcAssert } from '../../../test/property'

import {
  canClone,
  clampIndex,
  flickTarget,
  indexAtPosition,
  isClonePosition,
  positionOf,
  slideSlots,
  wrapIndex,
  indexAtOffset,
  offsetForIndex,
  positionText,
  resolveActiveKey,
  slideGeometry,
  slideLabel,
  stepIndex,
} from './carouselMath'

const PHONE = { viewportWidth: 290, peek: 24, gap: 12 }

describe('slideGeometry', () => {
  it('leaves the peek and one gap for the next slide on a phone column', () => {
    const geometry = slideGeometry({ ...PHONE, count: 9 })

    expect(geometry.slideWidth).toBe(254)
    expect(geometry.step).toBe(266)
    expect(geometry.maxOffset).toBe(8 * 266)
  })

  it('gives a single slide the whole viewport and no scroll range', () => {
    expect(slideGeometry({ ...PHONE, count: 1 })).toEqual({
      slideWidth: 290,
      step: 302,
      maxOffset: 0,
      padding: 0,
      trailing: 0,
      align: 'start',
    })
  })

  it('caps a slide on a wide column so more of the next one shows', () => {
    const geometry = slideGeometry({
      viewportWidth: 780,
      peek: 24,
      gap: 12,
      count: 3,
      maxSlideWidth: 480,
    })

    expect(geometry.slideWidth).toBe(480)
  })

  it('never produces a negative width for a viewport narrower than the peek', () => {
    expect(slideGeometry({ viewportWidth: 10, peek: 24, gap: 12, count: 2 }).slideWidth).toBe(0)
  })
})

describe('indexAtOffset and offsetForIndex', () => {
  const nine = slideGeometry({ ...PHONE, count: 9 })

  it('reads the nearest slide start mid-swipe', () => {
    expect(indexAtOffset(0, 9, nine)).toBe(0)
    expect(indexAtOffset(140, 9, nine)).toBe(1)
    expect(indexAtOffset(266 * 3 + 20, 9, nine)).toBe(3)
  })

  it('rests the last slide at the end of the content', () => {
    expect(offsetForIndex(8, 9, nine)).toBe(nine.maxOffset)
    expect(indexAtOffset(nine.maxOffset, 9, nine)).toBe(8)
  })

  it('always reads the first slide with one or no slides', () => {
    expect(indexAtOffset(500, 1, slideGeometry({ ...PHONE, count: 1 }))).toBe(0)
    expect(indexAtOffset(500, 0, slideGeometry({ ...PHONE, count: 0 }))).toBe(0)
  })
})

const phoneGeometry = fc.record({
  viewportWidth: fc.integer({ min: 200, max: 900 }),
  peek: fc.constantFrom(16, 24, 32),
  gap: fc.constantFrom(8, 12, 16),
  count: fc.integer({ min: 2, max: 40 }),
})

describe('properties', () => {
  it('every slide can reach its resting place, whatever the alignment or cap', () => {
    const aligned = fc.record({
      align: fc.constantFrom('start' as const, 'center' as const),
      maxSlideWidth: fc.option(fc.integer({ min: 80, max: 900 }), { nil: undefined }),
    })
    fcAssert(
      fc.property(phoneGeometry, aligned, (input, options) => {
        const geometry = slideGeometry({ ...input, ...options })
        for (let index = 0; index < input.count; index += 1) {
          const offset = offsetForIndex(index, input.count, geometry)
          expect(offset).toBeCloseTo(index * geometry.step, 6)
          expect(indexAtOffset(offset, input.count, geometry)).toBe(index)
        }
      })
    )
  })

  it('an uncapped slide at its own offset reads back as itself', () => {
    fcAssert(
      fc.property(phoneGeometry, fc.nat(), (input, raw) => {
        const geometry = slideGeometry(input)
        const index = raw % input.count
        expect(
          indexAtOffset(offsetForIndex(index, input.count, geometry), input.count, geometry)
        ).toBe(index)
      })
    )
  })

  it('any offset, however hostile, reads as a slide that exists', () => {
    fcAssert(
      fc.property(phoneGeometry, fc.double({ noNaN: false }), (input, offset) => {
        const index = indexAtOffset(offset, input.count, slideGeometry(input))
        expect(index).toBeGreaterThanOrEqual(0)
        expect(index).toBeLessThan(input.count)
        expect(Number.isInteger(index)).toBe(true)
      })
    )
  })

  it('stepping never leaves the set and never wraps', () => {
    fcAssert(
      fc.property(
        fc.integer({ min: 1, max: 40 }),
        fc.nat(),
        fc.integer({ min: -3, max: 3 }),
        (count, raw, delta) => {
          const index = raw % count
          const next = stepIndex(index, delta, count)
          expect(next).toBe(Math.min(count - 1, Math.max(0, index + delta)))
        }
      )
    )
  })

  it('the current key survives any change that keeps it', () => {
    fcAssert(
      fc.property(
        fc.uniqueArray(fc.string({ minLength: 1 }), { minLength: 1, maxLength: 20 }),
        fc.nat(),
        fc.nat(),
        (keys, pick, drop) => {
          const active = keys[pick % keys.length]
          const others = keys.filter((key) => key !== active)
          const kept = [...others.slice(0, drop % (others.length + 1)), active]
          expect(resolveActiveKey(kept, active, pick % keys.length)).toBe(active)
        }
      )
    )
  })

  it('a removed current key hands over to a slide within one position of where it was', () => {
    fcAssert(
      fc.property(
        fc.uniqueArray(fc.string({ minLength: 1 }), { minLength: 2, maxLength: 20 }),
        fc.nat(),
        (keys, pick) => {
          const index = pick % keys.length
          const remaining = keys.filter((_, i) => i !== index)
          const next = resolveActiveKey(remaining, keys[index], index)
          expect(next).toBeDefined()
          expect(Math.abs(remaining.indexOf(next as string) - index)).toBeLessThanOrEqual(1)
        }
      )
    )
  })
})

describe('resolveActiveKey', () => {
  it('keeps the card in view when a card before it disappears', () => {
    expect(resolveActiveKey(['a', 'c', 'd', 'e'], 'd', 3)).toBe('d')
  })

  it('moves to the new last card when the current last card disappears', () => {
    expect(resolveActiveKey(['a', 'b'], 'c', 2)).toBe('b')
  })

  it('has nothing to show with no slides', () => {
    expect(resolveActiveKey([], 'a', 0)).toBeUndefined()
  })
})

describe('text', () => {
  it('prints the position between the arrows', () => {
    expect(positionText(1, 9)).toBe('2 of 9')
  })

  it('names a slide by position then label', () => {
    expect(slideLabel(0, 2, 'Bench press')).toBe('1 of 2: Bench press')
    expect(slideLabel(0, 2, '')).toBe('1 of 2')
  })

  it('clamps nonsense indexes rather than print a slide that does not exist', () => {
    expect(clampIndex(Number.NaN, 3)).toBe(0)
    expect(positionText(12, 3)).toBe('3 of 3')
  })
})

describe('flickTarget', () => {
  const nine = slideGeometry({ ...PHONE, count: 9 })
  const release = (startIndex: number, offset: number, velocity: number) =>
    flickTarget({ startIndex, offset, velocity, count: 9, geometry: nine })

  it('moves exactly one card on a flick, however far the hand threw it', () => {
    expect(release(2, 700, 2.4)).toBe(3)
    expect(release(2, 500, -2.4)).toBe(1)
  })

  it('stays where a slow drag left it', () => {
    expect(release(2, 266 * 4 + 10, 0.6)).toBe(4)
  })

  it('does not run off either end', () => {
    expect(release(0, 0, -3)).toBe(0)
    expect(release(8, nine.maxOffset, 3)).toBe(8)
  })

  it('never leaves the set, for any hand speed', () => {
    fcAssert(
      fc.property(
        fc.integer({ min: 0, max: 8 }),
        fc.double({ min: -20, max: 20, noNaN: true }),
        (startIndex, velocity) => {
          const index = release(startIndex, 500, velocity)
          expect(index).toBeGreaterThanOrEqual(0)
          expect(index).toBeLessThan(9)
          expect(Math.abs(index - startIndex)).toBeLessThanOrEqual(Math.abs(velocity) > 0.8 ? 1 : 8)
        }
      )
    )
  })
})

describe('a hint on both sides', () => {
  const centred = slideGeometry({ ...PHONE, count: 9, align: 'center' })

  it('takes a hint and a gap off each side and insets the content so the ends can centre', () => {
    expect(centred.slideWidth).toBe(290 - 2 * (24 + 12))
    expect(centred.padding).toBe((290 - centred.slideWidth) / 2)
  })

  it('centres every slide, first and last included', () => {
    for (const index of [0, 4, 8]) {
      expect(indexAtOffset(offsetForIndex(index, 9, centred), 9, centred)).toBe(index)
    }
    expect(offsetForIndex(0, 9, centred)).toBe(0)
    expect(offsetForIndex(8, 9, centred)).toBe(centred.maxOffset)
  })
})

describe('slides lined up with the left edge', () => {
  it('leaves the rest of the view free after the last slide', () => {
    expect(slideGeometry({ ...PHONE, count: 9, align: 'start' }).trailing).toBe(290 - 254)
  })

  it('adds no room after a single slide', () => {
    const capped = { ...PHONE, count: 1, maxSlideWidth: 160 }
    expect(slideGeometry({ ...capped, align: 'start' }).trailing).toBe(0)
  })
})

describe('looping', () => {
  it('needs three slides before a copy stops duplicating a visible one', () => {
    expect(canClone(2)).toBe(false)
    expect(canClone(3)).toBe(true)
  })

  it('renders the last slide before the first and the first after the last', () => {
    expect(slideSlots(3, true)).toEqual([
      { index: 2, isClone: true },
      { index: 0, isClone: false },
      { index: 1, isClone: false },
      { index: 2, isClone: false },
      { index: 0, isClone: true },
    ])
  })

  it('leaves the order alone when it cannot clone', () => {
    expect(slideSlots(3, false)).toEqual([
      { index: 0, isClone: false },
      { index: 1, isClone: false },
      { index: 2, isClone: false },
    ])
  })

  it('reads a copy as the slide it copies, so the counter never names a copy', () => {
    expect(indexAtPosition(0, 3, true)).toBe(2)
    expect(indexAtPosition(4, 3, true)).toBe(0)
    expect(indexAtPosition(2, 3, true)).toBe(1)
    expect(indexAtPosition(2, 3, false)).toBe(2)
  })

  it('knows which positions are copies', () => {
    expect(isClonePosition(0, 3, true)).toBe(true)
    expect(isClonePosition(4, 3, true)).toBe(true)
    expect(isClonePosition(1, 3, true)).toBe(false)
    expect(isClonePosition(0, 3, false)).toBe(false)
  })

  it('puts a slide one place later once a copy leads', () => {
    expect(positionOf(0, true)).toBe(1)
    expect(positionOf(0, false)).toBe(0)
  })

  it('wraps both ways', () => {
    expect(wrapIndex(8, 1, 9)).toBe(0)
    expect(wrapIndex(0, -1, 9)).toBe(8)
    expect(wrapIndex(3, 1, 9)).toBe(4)
  })

  it('always names a slide that exists, whatever the step', () => {
    fcAssert(
      fc.property(
        fc.integer({ min: 1, max: 20 }),
        fc.nat(),
        fc.integer({ min: -5, max: 5 }),
        (count, raw, delta) => {
          const index = wrapIndex(raw % count, delta, count)
          expect(index).toBeGreaterThanOrEqual(0)
          expect(index).toBeLessThan(count)
        }
      )
    )
  })

  it('a copy at either end maps back to a real slide for any slide count', () => {
    fcAssert(
      fc.property(fc.integer({ min: 3, max: 20 }), (count) => {
        expect(indexAtPosition(0, count, true)).toBe(count - 1)
        expect(indexAtPosition(count + 1, count, true)).toBe(0)
      })
    )
  })
})
