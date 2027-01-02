import { describe, expect, it } from 'vitest'
import {
  arrowStyles,
  portalPosition,
  tipCardPosition,
  tooltipPositionStyles,
  type TooltipPlacement,
} from './tooltipPosition'

const rect = { top: 100, left: 200, bottom: 140, right: 280, width: 80, height: 40 }

describe('portalPosition', () => {
  it('centres above the trigger with an 8px gap for top', () => {
    expect(portalPosition(rect, 'top')).toEqual({
      top: 92,
      left: 240,
      transform: 'translate(-50%, -100%)',
    })
  })

  it('centres below the trigger for bottom', () => {
    expect(portalPosition(rect, 'bottom')).toEqual({
      top: 148,
      left: 240,
      transform: 'translate(-50%, 0%)',
    })
  })

  it('centres vertically to the left and right of the trigger', () => {
    expect(portalPosition(rect, 'left')).toEqual({
      top: 120,
      left: 192,
      transform: 'translate(-100%, -50%)',
    })
    expect(portalPosition(rect, 'right')).toEqual({
      top: 120,
      left: 288,
      transform: 'translate(0%, -50%)',
    })
  })

  it('ignores the start and end half of a placement', () => {
    expect(portalPosition(rect, 'top-start')).toEqual(portalPosition(rect, 'top'))
    expect(portalPosition(rect, 'bottom-end')).toEqual(portalPosition(rect, 'bottom'))
  })
})

describe('placement class maps', () => {
  const placements: TooltipPlacement[] = [
    'top',
    'top-start',
    'top-end',
    'bottom',
    'bottom-start',
    'bottom-end',
    'left',
    'right',
  ]

  it('give every placement an arrow and a box position', () => {
    for (const placement of placements) {
      expect(arrowStyles[placement]).toContain('-surface-overlay')
      expect(tooltipPositionStyles[placement]).toMatch(/(top|bottom|left|right)-full/)
    }
  })
})

describe('tipCardPosition', () => {
  const card = { width: 120, height: 50 }
  const screen = { width: 390, height: 800 }
  const at = (placement: TooltipPlacement, anchor = rect) =>
    tipCardPosition({ anchor, card, screen, placement })
  const moved = (left: number, top: number) => ({
    ...rect,
    left,
    top,
    right: left + rect.width,
    bottom: top + rect.height,
  })

  it.each<[TooltipPlacement, { left: number; top: number }]>([
    ['top', { left: 180, top: 42 }],
    ['top-start', { left: 200, top: 42 }],
    ['top-end', { left: 160, top: 42 }],
    ['bottom', { left: 180, top: 148 }],
    ['left', { left: 72, top: 95 }],
  ])('opens on the asked side for %s', (placement, expected) => {
    expect(at(placement)).toEqual(expected)
  })

  it('takes the other side when the asked one has no room', () => {
    expect(at('top', moved(200, 20)).top).toBe(68)
    expect(at('bottom', moved(200, 750)).top).toBe(692)
    expect(at('right', moved(300, 100)).left).toBe(172)
  })

  it('stays on the screen beside a trigger at either edge', () => {
    expect(at('top', moved(0, 300)).left).toBe(8)
    expect(at('top', moved(310, 300)).left).toBe(390 - 8 - 120)
  })
})
