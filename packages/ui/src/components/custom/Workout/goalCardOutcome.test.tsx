import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { getSemanticColors } from '../../../theme/tokens/semantic'
import { alpha } from '../../../utils/colors'
import { GoalCard, type GoalCardMilestone, type GoalCardProps } from './GoalCard'
import { WEEK_COLUMN } from './GoalTrajectoryMini'
import { PRIMARY_GOAL_SCENARIOS } from './primaryGoal-fixture'

const dark = getSemanticColors('dark')
const SCENARIO = PRIMARY_GOAL_SCENARIOS.onTrack
const TARGET = 185

const SIZES = ['full', 'compact'] as const
type Size = (typeof SIZES)[number]

const READINGS = { 'short of': 184, at: TARGET, past: 187 } as const
type Landing = keyof typeof READINGS

const OUTCOMES = {
  goal_met: {
    badge: 'Goal met',
    color: dark['status-success'],
    hero: { 'short of': 'Reached goal', at: 'Reached goal', past: 'Reached goal' },
  },
  beyond_goal: {
    badge: 'Beyond goal',
    color: dark['status-info'],
    hero: { 'short of': 'Reached goal', at: 'Reached goal', past: '+2 lb beyond goal' },
  },
  missed: {
    badge: 'Missed',
    color: dark['text-tertiary'],
    hero: { 'short of': '1 lb short of goal', at: '8 x 185 lb', past: '8 x 185 lb' },
  },
} as const
type Outcome = keyof typeof OUTCOMES

/** What a caller may leave in the milestone while the card's own status states an outcome. */
const CONFLICTS: Record<string, Partial<GoalCardMilestone>> = {
  'a pace status': { status: 'on_track' },
  'an open state': { status: 'behind', state: 'upcoming' },
  'a hit state': { status: 'on_track', state: 'hit' },
  'a short reach': { status: 'on_track', reach: 'short' },
  'a beyond reach': { status: 'on_track', reach: 'beyond' },
}

/** The block is still in week 4, so the week count cannot settle the verdict for the card. */
function cardProps(
  status: GoalCardProps['status'],
  size: Size,
  load: number,
  milestone: Partial<GoalCardMilestone>
): GoalCardProps {
  const actuals = [
    { weekIndex: 1, value: 175 },
    { weekIndex: 4, value: load },
  ]
  const chart = { committed: TARGET, stretch: 195, actuals }
  return {
    title: 'Bench press',
    status,
    size,
    statusForm: 'pill',
    chartWidth: size === 'full' ? 1200 : 408,
    milestone: { ...SCENARIO.milestone, latest: { reps: 8, load }, ...milestone },
    ...(size === 'full'
      ? { goal: { ...SCENARIO.goal!, ...chart } }
      : { trend: { ...chart, goalWeek: 6, unit: 'lb' } }),
  }
}

function expectHero(text: string, color: string) {
  const [hero] = screen.getAllByTestId('goal-milestone-hero')
  expect(hero.textContent?.replace(/\s+/g, ' ')).toBe(text)
  expect(hero).toHaveStyle({ color })
}

function expectLine(size: Size, color: string) {
  const full = size === 'full'
  const line = screen.getByTestId(
    full ? 'goal-trajectory-chart-actual-line' : 'goal-trajectory-mini-line'
  )
  expect(line).toHaveAttribute('stroke', full ? color : alpha(color, WEEK_COLUMN.lineAlpha))
}

describe.each(SIZES)('a stated outcome on the %s goal card', (size) => {
  const outcomes = Object.keys(OUTCOMES) as Outcome[]
  const landings = Object.keys(READINGS) as Landing[]
  const conflicts = Object.keys(CONFLICTS)
  const rows = outcomes.flatMap((outcome) =>
    landings.flatMap((landing) => conflicts.map((conflict) => ({ outcome, landing, conflict })))
  )

  it.each(rows)(
    'says $outcome in badge, hero and line, a reading $landing the target, over $conflict',
    ({ outcome, landing, conflict }) => {
      const { badge, color, hero } = OUTCOMES[outcome]
      render(<GoalCard {...cardProps(outcome, size, READINGS[landing], CONFLICTS[conflict])} />)

      expect(screen.getByTestId('goal-card-status')).toHaveTextContent(badge)
      expectHero(hero[landing], color)
      expectLine(size, color)
    }
  )

  it('keeps an outcome left in the milestone from overruling a card that states pace', () => {
    render(<GoalCard {...cardProps('behind', size, 184, { status: 'missed' })} />)

    expect(screen.getByTestId('goal-card-status')).toHaveTextContent('Behind')
    expectHero('1 lb to goal', dark['status-warning'])
    expectLine(size, dark['status-warning'])
  })
})
