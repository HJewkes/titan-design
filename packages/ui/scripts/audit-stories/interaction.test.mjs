// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  FOCUS_RING_CLIPPED,
  FOCUS_RING_MISSING,
  FOCUS_RING_OBSCURED,
  FOCUS_RING_UNCHECKED,
  HOVER_ONLY_CONTENT,
  KINDS,
  RULES,
  STATE_NO_CHANGE,
  STATE_SHIFT,
  contrastRatio,
  judge,
  judgeFocus,
  judgeHoverOnly,
  judgeStates,
  ringOf,
} from './interaction.mjs'

// Synthetic snapshots in the driver's shape. LOOK_* are joined computed-style strings.
const LOOK_REST = 'rgb(255, 255, 255)|rgb(37, 99, 235)|none'
const LOOK_HOVER = 'rgb(255, 255, 255)|rgb(29, 78, 216)|none'
const NO_RING = {
  outlineStyle: 'none',
  outlineWidth: '0px',
  outlineOffset: '0px',
  outlineColor: 'rgb(0, 0, 0)',
  boxShadow: 'none',
  borderTopWidth: '0px',
  borderTopColor: 'rgb(0, 0, 0)',
}
const OUTLINE_RING = {
  ...NO_RING,
  outlineStyle: 'solid',
  outlineWidth: '2px',
  outlineOffset: '2px',
  outlineColor: 'rgb(255, 121, 0)',
}
const DRAWER = { box: [100, 100, 80, 32], clips: [], backdrop: 'rgb(17, 17, 17)' }
const FOCUS_DETAIL = { chain: [DRAWER], topmost: [true, true, true, true, true], coveredBy: null }
const SIBLING_BOX = [0, 140, 200, 20]

const state = (extra = {}) => ({
  look: [LOOK_REST],
  ring: [NO_RING],
  boxes: { 7: SIBLING_BOX },
  texts: ['Save'],
  ...extra,
})
const focusState = (extra = {}, detail = {}) =>
  state({
    look: [LOOK_HOVER],
    ring: [OUTLINE_RING],
    focus: { ...FOCUS_DETAIL, ...detail },
    ...extra,
  })
const clipped = (clips) => ({ chain: [{ ...DRAWER, clips }] })

// A target whose every state differs from rest and moves nothing: no findings.
const target = (states = {}) => ({
  selector: '[data-testid="t"]',
  states: {
    rest: state(),
    hover: state({ look: [LOOK_HOVER] }),
    focus: focusState(),
    press: state({ look: [LOOK_HOVER] }),
    ...states,
  },
})
const moved = (dy) => ({ 7: [SIBLING_BOX[0], SIBLING_BOX[1] + dy, SIBLING_BOX[2], SIBLING_BOX[3]] })

describe('interaction module contract', () => {
  it('maps every kind to its DR-IX rule', () => {
    expect(Object.keys(RULES).sort()).toEqual([...KINDS].sort())
    expect(RULES[STATE_NO_CHANGE]).toBe('DR-IX-05')
    expect(RULES[STATE_SHIFT]).toBe('DR-IX-12')
    expect(RULES[HOVER_ONLY_CONTENT]).toBe('DR-IX-08')
    expect(
      [FOCUS_RING_MISSING, FOCUS_RING_CLIPPED, FOCUS_RING_OBSCURED, FOCUS_RING_UNCHECKED].map(
        (k) => RULES[k]
      )
    ).toEqual(['DR-IX-03', 'DR-IX-03', 'DR-IX-03', 'DR-IX-03'])
  })

  it('gives no finding for a target that changes in every state and moves nothing', () => {
    expect(judge([target()], { 7: '.sibling' })).toEqual([])
  })

  it('never throws on a target with no snapshots', () => {
    expect(judge([{ selector: '.x' }, { selector: '.y', states: {} }])).toEqual([])
  })
})

describe('judgeStates: state-no-change (DR-IX-05)', () => {
  it('flags a hover identical to rest', () => {
    const findings = judgeStates(target({ hover: state() }))

    expect(findings).toEqual([
      {
        kind: STATE_NO_CHANGE,
        selector: '[data-testid="t"]',
        detail:
          'hover looks the same as rest (colour, background, border, shadow, outline, transform, opacity and underline unchanged)',
      },
    ])
  })

  it('lists every unchanged state in one finding', () => {
    const findings = judgeStates(target({ hover: state(), press: state() }))

    expect(findings).toHaveLength(1)
    expect(findings[0].detail).toMatch(/^hover, press look the same as rest/)
  })

  it('counts a change in any subtree node, not only the target', () => {
    const rest = state({ look: [LOOK_REST, 'label-rest'] })
    const hover = state({ look: [LOOK_REST, 'label-hover'] })

    expect(judgeStates(target({ rest, hover }))).toEqual([])
  })

  it('skips a state the driver could not reach', () => {
    expect(judgeStates(target({ focus: null }))).toEqual([])
  })
})

describe('judgeStates: state-shift (DR-IX-12)', () => {
  it('flags a sibling box that moves 4px on hover', () => {
    const findings = judgeStates(
      target({ hover: state({ look: [LOOK_HOVER], boxes: moved(4) }) }),
      {
        7: 'div:nth-of-type(2)',
      }
    )

    expect(findings).toEqual([
      {
        kind: STATE_SHIFT,
        selector: '[data-testid="t"]',
        detail: 'hover moves div:nth-of-type(2) by 4px (limit 1px)',
      },
    ])
  })

  it('gives no finding for a 1px move', () => {
    const hover = state({ look: [LOOK_HOVER], boxes: moved(1) })

    expect(judgeStates(target({ hover }))).toEqual([])
  })

  it('reports the largest move across states, including a resize', () => {
    const press = state({ look: [LOOK_HOVER], boxes: { 7: [0, 140, 206, 20] } })
    const hover = state({ look: [LOOK_HOVER], boxes: moved(3) })

    const [finding] = judgeStates(target({ hover, press }))

    expect(finding.detail).toBe('press moves node 7 by 6px (limit 1px)')
  })

  it('ignores a node that appears from an empty box (a display: none tooltip opening)', () => {
    const rest = state({ boxes: { ...moved(0), 8: [0, 0, 0, 0] } })
    const hover = state({ look: [LOOK_HOVER], boxes: { ...moved(0), 8: [24, 68, 120, 24] } })

    expect(judgeStates(target({ rest, hover }))).toEqual([])
  })

  it('ignores a node that only exists in the state (a portal opening)', () => {
    const hover = state({ look: [LOOK_HOVER], boxes: { ...moved(0), 9: [0, 0, 100, 40] } })

    expect(judgeStates(target({ hover }))).toEqual([])
  })
})

describe('ringOf and contrastRatio', () => {
  it('reads a 2px outline with its offset as the ring extent', () => {
    expect(ringOf(NO_RING, OUTLINE_RING)).toMatchObject({ via: 'outline', width: 2, extent: 4 })
  })

  it('reads a Tailwind ring as the outer shadow layer minus the offset layer', () => {
    const focus = {
      ...NO_RING,
      boxShadow: 'rgb(17, 17, 17) 0px 0px 0px 2px, rgb(255, 121, 0) 0px 0px 0px 4px',
    }

    expect(ringOf(NO_RING, focus)).toMatchObject({ via: 'box-shadow', width: 2, extent: 4 })
  })

  it('ignores a shadow layer that rest already had', () => {
    const lift = { ...NO_RING, boxShadow: 'rgba(0, 0, 0, 0.3) 0px 2px 6px 2px' }

    expect(ringOf(lift, lift)).toBeNull()
  })

  it('computes the WCAG ratio of black on white as 21', () => {
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21, 5)
  })
})

describe('judgeFocus: focus-ring-* (DR-IX-03)', () => {
  it('flags a focus state that adds no indicator', () => {
    const focus = focusState({ ring: [NO_RING] })

    const findings = judgeFocus(target({ focus }))

    expect(findings).toEqual([
      {
        kind: FOCUS_RING_MISSING,
        selector: '[data-testid="t"]',
        detail: 'no focus indicator: outline, box-shadow and border match rest',
      },
    ])
  })

  it('flags a 1px outline as too thin', () => {
    const focus = focusState({ ring: [{ ...OUTLINE_RING, outlineWidth: '1px' }] })

    expect(judgeFocus(target({ focus }))[0].detail).toBe('outline ring 1px wide (limit 2px)')
  })

  it('flags a ring under 3:1 against the backdrop', () => {
    const ring = [{ ...OUTLINE_RING, outlineColor: 'rgb(40, 40, 40)' }]

    const [finding] = judgeFocus(target({ focus: focusState({ ring }) }))

    expect(finding.kind).toBe(FOCUS_RING_MISSING)
    expect(finding.detail).toMatch(/^outline ring #282828 on #111111 at 1\.\d\d:1 \(limit 3:1\)$/)
  })

  it('accepts a 2px border colour change that clears 3:1 against the rest border', () => {
    const border = { ...NO_RING, borderTopWidth: '2px', borderTopColor: 'rgb(60, 60, 60)' }
    const focused = { ...border, borderTopColor: 'rgb(255, 121, 0)' }

    const rest = state({ ring: [border] })

    const findings = judgeFocus(target({ rest, focus: focusState({ ring: [focused] }) }))

    expect(findings).toEqual([])
  })

  it('accepts a ring that a wrapper draws, as an input field wrapper does', () => {
    const rest = state({ ring: [NO_RING, NO_RING] })
    const focus = focusState(
      { ring: [NO_RING, OUTLINE_RING] },
      { chain: [DRAWER, { ...DRAWER, box: [96, 96, 88, 40] }] }
    )

    expect(judgeFocus(target({ rest, focus }))).toEqual([])
  })

  it('checks the clip of the wrapper that draws the ring', () => {
    const rest = state({ ring: [NO_RING, NO_RING] })
    const wrapper = { ...DRAWER, clips: [{ selector: '.scroller', rect: [100, 0, 400, 400] }] }
    const focus = focusState({ ring: [NO_RING, OUTLINE_RING] }, { chain: [DRAWER, wrapper] })

    const [finding] = judgeFocus(target({ rest, focus }))

    expect(finding.detail).toBe('outline ring clipped by 4px at .scroller (limit 0px)')
  })

  it('flags a ring that crosses a clipping ancestor', () => {
    const clips = [{ selector: '[data-testid="scroller"]', rect: [100, 0, 400, 400] }]

    const findings = judgeFocus(target({ focus: focusState({}, clipped(clips)) }))

    expect(findings).toEqual([
      {
        kind: FOCUS_RING_CLIPPED,
        selector: '[data-testid="t"]',
        detail: 'outline ring clipped by 4px at [data-testid="scroller"] (limit 0px)',
      },
    ])
  })

  it('gives no clipped finding when the ring fits inside the clip', () => {
    const clips = [{ selector: '.scroller', rect: [96, 96, 184, 136] }]

    expect(judgeFocus(target({ focus: focusState({}, clipped(clips)) }))).toEqual([])
  })

  it('flags a target that is covered at every sampled point', () => {
    const detail = {
      topmost: [false, false, null, false, false],
      coveredBy: '[data-testid="sheet"]',
    }

    const findings = judgeFocus(target({ focus: focusState({}, detail) }))

    expect(findings).toEqual([
      {
        kind: FOCUS_RING_OBSCURED,
        selector: '[data-testid="t"]',
        detail: 'none of 4 sampled points is topmost; covered by [data-testid="sheet"]',
      },
    ])
  })

  it('accepts a target that is partly covered (one point topmost)', () => {
    const detail = { topmost: [false, true, false, false, false], coveredBy: '.badge' }

    expect(judgeFocus(target({ focus: focusState({}, detail) }))).toEqual([])
  })

  it('skips a target the Tab did not land on', () => {
    expect(judgeFocus(target({ focus: null }))).toEqual([])
  })
})

describe('judgeFocus: ring contrast over a translucent or unknown base (DR-IX-03)', () => {
  const ORANGE = 'rgb(255, 121, 0)'
  const DIM = 'rgb(40, 40, 40)'
  const CLEAR = 'rgba(0, 0, 0, 0)'
  const bordered = (colour, width = '2px') => ({
    ...NO_RING,
    borderTopWidth: width,
    borderTopColor: colour,
  })
  const over = (backdrop) => ({ chain: [{ ...DRAWER, backdrop }] })
  const judgeBorder = (before, after, detail = {}) =>
    judgeFocus(
      target({
        rest: state({ ring: [bordered(before)] }),
        focus: focusState({ ring: [bordered(after)] }, detail),
      })
    )
  const found = (kind, detail) => [{ kind, selector: '[data-testid="t"]', detail }]

  it('accepts a ring over a transparent rest border that clears 3:1 on the backdrop', () => {
    expect(judgeBorder(CLEAR, ORANGE)).toEqual([])
  })

  it('flags a ring over a transparent rest border that is under 3:1 on the backdrop', () => {
    const findings = judgeBorder(CLEAR, DIM)

    expect(findings.map((f) => f.kind)).toEqual([FOCUS_RING_MISSING])
    expect(findings[0].detail).toMatch(
      /^border ring #282828 on #111111 at 1\.\d\d:1 \(limit 3:1\)$/
    )
  })

  it('composites a translucent rest border over the backdrop before judging', () => {
    const findings = judgeBorder('rgba(255, 255, 255, 0.5)', ORANGE)

    expect(findings.map((f) => f.kind)).toEqual([FOCUS_RING_MISSING])
    expect(findings[0].detail).toMatch(/^border ring #ff7900 on #888888 at /)
  })

  it('says a ring over a transparent rest border was not checked without a backdrop', () => {
    expect(judgeBorder(CLEAR, ORANGE, over(null))).toEqual(
      found(FOCUS_RING_UNCHECKED, 'border ring contrast not checked: no ancestor background found')
    )
  })

  it('says an outline ring over a translucent backdrop was not checked', () => {
    const detail = over('rgba(0, 0, 0, 0.5)')

    expect(judgeFocus(target({ focus: focusState({}, detail) }))).toEqual(
      found(
        FOCUS_RING_UNCHECKED,
        'outline ring contrast not checked: backdrop rgba(0, 0, 0, 0.5) is translucent'
      )
    )
  })

  it('says a shadow ring over an unreadable backdrop was not checked', () => {
    const ring = [{ ...NO_RING, boxShadow: 'rgb(255, 121, 0) 0px 0px 0px 2px' }]

    expect(judgeFocus(target({ focus: focusState({ ring }, over('oklab(0.2 0 0)')) }))).toEqual(
      found(
        FOCUS_RING_UNCHECKED,
        'box-shadow ring contrast not checked: backdrop oklab(0.2 0 0) cannot be read'
      )
    )
  })

  it('judges a ring over an opaque rest border without needing a backdrop', () => {
    expect(judgeBorder('rgb(60, 60, 60)', ORANGE, over(null))).toEqual([])
  })

  it('reports only the width of a thin ring whose contrast cannot be checked', () => {
    const ring = [{ ...OUTLINE_RING, outlineWidth: '1px' }]

    const findings = judgeFocus(target({ focus: focusState({ ring }, over(null)) }))

    expect(findings.map((f) => f.kind)).toEqual([FOCUS_RING_MISSING])
  })
})

describe('judgeFocus: translucent ring colour (DR-IX-03)', () => {
  const VIVID = 'rgba(255, 121, 0, 0.8)'
  const FAINT = 'rgba(255, 255, 255, 0.2)'
  const bordered = (colour) => ({ ...NO_RING, borderTopWidth: '2px', borderTopColor: colour })
  const drawn = {
    outline: (colour) => [NO_RING, { ...OUTLINE_RING, outlineColor: colour }],
    'box-shadow': (colour) => [NO_RING, { ...NO_RING, boxShadow: `${colour} 0px 0px 0px 2px` }],
    border: (colour) => [bordered('rgba(0, 0, 0, 0)'), bordered(colour)],
  }
  const judgeRing = ([before, after]) =>
    judgeFocus(target({ rest: state({ ring: [before] }), focus: focusState({ ring: [after] }) }))

  it.each(Object.keys(drawn))('accepts a translucent %s ring that clears 3:1', (via) => {
    expect(judgeRing(drawn[via](VIVID))).toEqual([])
  })

  it.each(Object.keys(drawn))('reports the real ratio of a faint translucent %s ring', (via) => {
    const findings = judgeRing(drawn[via](FAINT))

    expect(findings.map((f) => f.detail)).toEqual([
      `${via} ring #414141 on #111111 at 1.85:1 (limit 3:1)`,
    ])
  })

  it('flags a translucent ring by what it shows over the backdrop, not the replaced border', () => {
    const ring = [bordered('rgb(60, 60, 60)'), bordered('rgba(255, 255, 255, 0.4)')]

    expect(judgeRing(ring).map((f) => f.detail)).toEqual([
      'border ring #707070 on #3c3c3c at 2.23:1 (limit 3:1)',
    ])
  })
})

describe('judgeFocus: ring and rest border alpha by backdrop (DR-IX-03)', () => {
  const ORANGE = 'rgb(255, 121, 0)'
  const HALF_ORANGE = 'rgba(255, 121, 0, 0.5)'
  const WHITE = 'rgb(255, 255, 255)'
  const HALF_WHITE = 'rgba(255, 255, 255, 0.5)'
  const DARK = 'rgb(17, 17, 17)'
  const VEIL = 'rgba(0, 0, 0, 0.5)'
  const OKLAB = 'oklab(0.2 0 0)'

  const faint = (via, shown, base, ratio) => [
    FOCUS_RING_MISSING,
    `${via} ring ${shown} on ${base} at ${ratio}:1 (limit 3:1)`,
  ]
  const skipped = (via, why) => [FOCUS_RING_UNCHECKED, `${via} ring contrast not checked: ${why}`]
  const NO_BACKDROPS = [
    [VEIL, `backdrop ${VEIL} is translucent`],
    [null, 'no ancestor background found'],
    [OKLAB, `backdrop ${OKLAB} cannot be read`],
  ]

  const bordered = (colour) => ({ ...NO_RING, borderTopWidth: '2px', borderTopColor: colour })
  const judged = (before, after, backdrop) =>
    judgeFocus(
      target({
        rest: state({ ring: [before] }),
        focus: focusState({ ring: [after] }, { chain: [{ ...DRAWER, backdrop }] }),
      })
    ).map((f) => [f.kind, f.detail])
  const expected = (finding) => (finding ? [finding] : [])

  const onWhite = faint('border', '#ff7900', '#ffffff', '2.63')
  it.each([
    [WHITE, ORANGE, DARK, onWhite],
    [WHITE, HALF_ORANGE, DARK, null],
    [HALF_WHITE, ORANGE, DARK, faint('border', '#ff7900', '#888888', '1.35')],
    [HALF_WHITE, HALF_ORANGE, DARK, faint('border', '#884509', '#888888', '2.04')],
    ...NO_BACKDROPS.flatMap(([backdrop, why]) => [
      [WHITE, ORANGE, backdrop, onWhite],
      [WHITE, HALF_ORANGE, backdrop, skipped('border', why)],
      [HALF_WHITE, ORANGE, backdrop, skipped('border', why)],
      [HALF_WHITE, HALF_ORANGE, backdrop, skipped('border', why)],
    ]),
  ])('judges rest border %s, ring %s, backdrop %s', (rest, ring, backdrop, finding) => {
    expect(judged(bordered(rest), bordered(ring), backdrop)).toEqual(expected(finding))
  })

  const drawn = {
    outline: (colour) => ({ ...OUTLINE_RING, outlineColor: colour }),
    'box-shadow': (colour) => ({ ...NO_RING, boxShadow: `${colour} 0px 0px 0px 2px` }),
  }
  it.each(
    Object.keys(drawn).flatMap((via) => [
      [via, ORANGE, DARK, null],
      [via, HALF_ORANGE, DARK, faint(via, '#884509', '#111111', '2.61')],
      ...NO_BACKDROPS.flatMap(([backdrop, why]) => [
        [via, ORANGE, backdrop, skipped(via, why)],
        [via, HALF_ORANGE, backdrop, skipped(via, why)],
      ]),
    ])
  )('judges a %s ring %s over backdrop %s', (via, ring, backdrop, finding) => {
    expect(judged(NO_RING, drawn[via](ring), backdrop)).toEqual(expected(finding))
  })
})

describe('judgeHoverOnly: hover-only-content (DR-IX-08)', () => {
  it('flags text that hover reveals and focus does not', () => {
    const hover = state({ look: [LOOK_HOVER], texts: ['Save', 'Saves a draft'] })

    const findings = judgeHoverOnly(target({ hover }))

    expect(findings).toEqual([
      {
        kind: HOVER_ONLY_CONTENT,
        selector: '[data-testid="t"]',
        detail: 'hover shows "Saves a draft"; keyboard focus does not',
      },
    ])
  })

  it('gives no finding when focus reveals the same text', () => {
    const texts = ['Save', 'Saves a draft']
    const hover = state({ look: [LOOK_HOVER], texts })

    expect(judgeHoverOnly(target({ hover, focus: focusState({ texts }) }))).toEqual([])
  })

  it('ignores text that was already visible at rest', () => {
    expect(judgeHoverOnly(target())).toEqual([])
  })
})
