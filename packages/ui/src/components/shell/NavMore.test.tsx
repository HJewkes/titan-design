import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within, act } from '@testing-library/react'
import { axe } from 'jest-axe'
import { SideNav, type SideNavItem } from './SideNav'
import { NavMore } from './NavMore'
import { workoutNavItems } from './workout/workoutNavItems'
import { setWindowWidth } from '../../test/window-width'

const LABELS = [
  'Live',
  'Review',
  'Plan',
  'Goals',
  'Check-in',
  'Body',
  'Weight',
  'Trends',
  'Records',
]

const items = (count: number): SideNavItem[] =>
  LABELS.slice(0, count).map((label) => ({ key: label.toLowerCase(), label, icon: null }))

function renderBar(count: number, activeKey = 'review', onNavigate = vi.fn()) {
  render(
    <SideNav items={items(count)} activeKey={activeKey} placement="bar" onNavigate={onNavigate} />
  )
  return onNavigate
}

const more = () => screen.getByRole('button', { name: 'More' })
const barButtons = () => within(screen.getByRole('navigation')).getAllByRole('button')
const drawer = () => screen.queryByRole('dialog', { name: 'More' })

/** RN-web shows a Modal at the end of its fade; jsdom never runs it, so end it by hand. */
function finishOpenAnimation() {
  const focusTrap = document.querySelector('[aria-modal="true"]')!.parentElement!
  fireEvent.animationEnd(focusTrap.parentElement!)
}

function openMore() {
  fireEvent.click(more())
  finishOpenAnimation()
  return within(screen.getByRole('dialog', { name: 'More' }))
}

describe('NavMore in the phone bottom bar', () => {
  afterEach(() => setWindowWidth(null))

  // Mutation caught: rendering More unconditionally.
  it('draws no More when every item fits the bar', () => {
    setWindowWidth(360)
    renderBar(6)
    expect(screen.queryByRole('button', { name: 'More' })).toBeNull()
    expect(barButtons()).toHaveLength(6)
  })

  // Mutation caught: splitting by a fixed count instead of the window width.
  it.each([
    [320, 4],
    [390, 5],
  ])('at %ipx shows %i of nine items plus More', (width, shown) => {
    setWindowWidth(width)
    renderBar(9)
    expect(barButtons()).toHaveLength(shown + 1)
    expect(more()).toHaveAttribute('aria-expanded', 'false')
  })

  // Mutation caught: dropping the unmeasured-window guard puts everything behind More.
  it('keeps every item in the bar before the window is measured', () => {
    renderBar(9)
    expect(screen.queryByRole('button', { name: 'More' })).toBeNull()
  })

  // Mutation caught: ignoring `pinned` sends Live to More.
  it('keeps a pinned item in the bar when it comes last', () => {
    setWindowWidth(390)
    const liveLast = [...items(9).slice(1), { ...workoutNavItems[0], icon: null }]
    render(<SideNav items={liveLast} activeKey="review" placement="bar" />)
    expect(
      within(screen.getByRole('navigation')).getByRole('button', { name: 'Live' })
    ).toBeTruthy()
  })

  // Mutation caught: More taking aria-current, or losing the accent, when the page is inside it.
  it('marks More, not as the page, when the current page is inside it', () => {
    setWindowWidth(390)
    renderBar(9, 'weight')
    expect(within(more()).getByTestId('nav-item-accent')).toBeTruthy()
    expect(more()).not.toHaveAttribute('aria-current')
    const panel = openMore()
    expect(panel.getByRole('button', { name: 'Weight' })).toHaveAttribute('aria-current', 'page')
  })

  // Mutation caught: no focus call on the drawer's first target.
  it('opens a drawer of the overflow and moves focus into it, onto the current page', () => {
    setWindowWidth(390)
    renderBar(9, 'weight')
    const panel = openMore()
    expect(panel.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Body',
      'Weight',
      'Trends',
      'Records',
    ])
    expect(more()).toHaveAttribute('aria-expanded', 'true')
    expect(document.activeElement).toBe(panel.getByRole('button', { name: 'Weight' }))
  })

  // Mutations caught: choosing not closing, and the focus-return effect removed.
  it('closes on choosing an item, navigates, and returns focus to More', () => {
    setWindowWidth(390)
    const onNavigate = renderBar(9)
    fireEvent.click(openMore().getByRole('button', { name: 'Trends' }))
    expect(onNavigate).toHaveBeenCalledWith('trends')
    expect(drawer()).toBeNull()
    expect(document.activeElement).toBe(more())
  })

  it('closes on Escape and returns focus to More', () => {
    setWindowWidth(390)
    renderBar(9)
    openMore()
    act(() => {
      fireEvent.keyUp(document, { key: 'Escape' })
    })
    expect(drawer()).toBeNull()
    expect(document.activeElement).toBe(more())
  })

  it('closes on a press on the scrim above the bar', () => {
    setWindowWidth(390)
    renderBar(9)
    openMore()
    fireEvent.click(screen.getByTestId('drawer-backdrop'))
    expect(drawer()).toBeNull()
  })

  // Mutation caught: the inset closer missing, so a press on the bar (and on More) does nothing.
  it('closes on a press on the bar it keeps clear, More included', () => {
    setWindowWidth(390)
    render(<NavMore items={items(9).slice(5)} activeKey="review" bottomInset={56} />)
    openMore()
    fireEvent.click(screen.getByTestId('drawer-inset-backdrop'))
    expect(drawer()).toBeNull()
  })

  it.each([600, 1920])('keeps the rail with no More at %ipx', (width) => {
    setWindowWidth(width)
    render(<SideNav items={items(9)} activeKey="review" />)
    expect(screen.queryByRole('button', { name: 'More' })).toBeNull()
    expect(barButtons()).toHaveLength(9)
  })

  it('keeps one navigation landmark with the drawer open', () => {
    setWindowWidth(390)
    renderBar(9)
    openMore()
    expect(screen.getAllByRole('navigation')).toHaveLength(1)
  })

  it('has no a11y violations closed or open', async () => {
    setWindowWidth(390)
    renderBar(9, 'weight')
    expect(await axe(document.body)).toHaveNoViolations()
    openMore()
    expect(await axe(document.body)).toHaveNoViolations()
  })
})
