import { useEffect } from 'react'
import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Text } from 'react-native'
import { axe } from 'jest-axe'
import { WorkoutShell, DashboardShell } from './WorkoutShell'
import { workoutNavItems } from './workoutNavItems'
import { type SideNavItem } from '../SideNav'
import { capturedByNode } from '../../../test/classname-capture'
import { setWindowWidth } from '../../../test/window-width'

describe('WorkoutShell', () => {
  it('composes the SideNav rail and its categories', () => {
    render(<WorkoutShell activeKey="live" />)
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument()
    ;['Live', 'Review', 'Plan', 'Body'].forEach((name) => {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    })
  })

  it('renders the content-slot placeholder when no children are given', () => {
    render(<WorkoutShell activeKey="live" />)
    expect(screen.getByText('main content region')).toBeInTheDocument()
  })

  it('mounts children in the content slot and drops the placeholder', () => {
    render(
      <WorkoutShell activeKey="review">
        <Text>my page body</Text>
      </WorkoutShell>
    )
    expect(screen.getByText('my page body')).toBeInTheDocument()
    expect(screen.queryByText('main content region')).not.toBeInTheDocument()
  })

  it('forwards nav taps through onNavigate', () => {
    const onNavigate = vi.fn()
    render(<WorkoutShell activeKey="live" onNavigate={onNavigate} />)
    fireEvent.click(screen.getByRole('button', { name: 'Body' }))
    expect(onNavigate).toHaveBeenCalledWith('body')
  })

  it('fills the generic top-bar slot with the workout chrome', () => {
    render(<WorkoutShell activeKey="live" state="rest" />)
    expect(screen.getByText('VOLTRAS')).toBeInTheDocument()
    expect(screen.getByText('REST')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Devices, Connected' })).toBeInTheDocument()
  })

  it('still exports the pre-AW-132 DashboardShell name', () => {
    expect(DashboardShell).toBe(WorkoutShell)
  })

  it('has no a11y violations', async () => {
    const { container } = render(<WorkoutShell activeKey="live" />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

const sixNavItems: SideNavItem[] = [
  ...workoutNavItems,
  { key: 'goals', label: 'Goals', icon: null },
  { key: 'checkin', label: 'Check-in', icon: null },
]

const navClasses = () => capturedByNode.get(screen.getByRole('navigation'))?.split(/\s+/) ?? []

const navFollowsContent = () =>
  Boolean(
    screen.getByText('page body').compareDocumentPosition(screen.getByRole('navigation')) &
    Node.DOCUMENT_POSITION_FOLLOWING
  )

function renderShell(activeKey = 'review') {
  return render(
    <WorkoutShell activeKey={activeKey} navItems={sixNavItems}>
      <Text>page body</Text>
    </WorkoutShell>
  )
}

describe('WorkoutShell nav placement by width', () => {
  afterEach(() => setWindowWidth(null))

  it('renders the nav as a bottom bar after the content at phone width, with no rail', () => {
    setWindowWidth(360)
    renderShell()
    expect(navClasses()).toEqual(expect.arrayContaining(['w-full', 'flex-row', 'border-t']))
    expect(navClasses()).not.toContain('w-[60px]')
    expect(navFollowsContent()).toBe(true)
  })

  it('keeps the left rail before the content at wall width, with no bottom bar', () => {
    setWindowWidth(1920)
    renderShell()
    expect(navClasses()).toContain('w-[60px]')
    expect(navClasses()).not.toContain('flex-row')
    expect(navFollowsContent()).toBe(false)
  })

  it('switches at titan’s sm edge: 599 is a phone, 600 is not', () => {
    setWindowWidth(599)
    const { unmount } = renderShell()
    expect(navClasses()).toContain('w-full')
    unmount()
    setWindowWidth(600)
    renderShell()
    expect(navClasses()).toContain('w-[60px]')
  })

  it.each([360, 390, 1920])('exposes exactly one navigation landmark at %ipx', (width) => {
    setWindowWidth(width)
    renderShell()
    expect(screen.getAllByRole('navigation')).toHaveLength(1)
  })

  it.each([360, 1920])('marks only the active item as the current page at %ipx', (width) => {
    setWindowWidth(width)
    renderShell('checkin')
    expect(screen.getByRole('button', { name: 'Check-in' })).toHaveAttribute('aria-current', 'page')
    const current = screen.getAllByRole('button').filter((b) => b.hasAttribute('aria-current'))
    expect(current).toHaveLength(1)
  })

  it('shares the bar between six items, each at least a 44px target', () => {
    setWindowWidth(360)
    renderShell()
    const navButtons = screen
      .getAllByRole('button')
      .filter((b) => screen.getByRole('navigation').contains(b))
    expect(navButtons).toHaveLength(6)
    navButtons.forEach((button) => {
      expect(capturedByNode.get(button)?.split(/\s+/)).toEqual(
        expect.arrayContaining(['h-[46px]', 'min-w-[44px]', 'flex-1'])
      )
    })
  })

  it('keeps the page mounted when the window crosses the breakpoint', () => {
    const onMount = vi.fn()
    function Page() {
      useEffect(onMount, [])
      return <Text>page body</Text>
    }
    setWindowWidth(1920)
    render(
      <WorkoutShell activeKey="live">
        <Page />
      </WorkoutShell>
    )
    setWindowWidth(360)
    expect(navFollowsContent()).toBe(true)
    expect(onMount).toHaveBeenCalledTimes(1)
  })

  it('has no a11y violations as a bottom bar', async () => {
    setWindowWidth(360)
    const { container } = renderShell()
    expect(await axe(container)).toHaveNoViolations()
  })
})
