import { useCallback, useEffect, useRef, useState } from 'react'

import { clamp01 } from './geometry/math'
import { TURN_DURATION_MS, ZOOM_SPRING_RATE } from './geometry/timeline'
import type { TurnState } from './geometry/types'

const MAX_STEP_MS = 34
/** The first frame after a change moves too, so the response is not a frame late. */
const FIRST_STEP_MS = 1000 / 60
const SPRING_SUBSTEP_MS = 4
const ZOOM_REST = 0.0005

interface Motion {
  turn: number
  zoom: number
  zoomVelocity: number
  zoomTarget: number
  /** A scrub in progress holds the turn where the pointer put it. */
  held: boolean
}

export interface TurnMotionOptions {
  /** Playback rate: 1 is the measured speed, 0.25 is quarter speed. */
  speed: number
  /** Snap to the target instead of animating. */
  instant: boolean
  /** When set, the turn follows this value and only the zoom animates. */
  progress?: number
}

function stepZoom(m: Motion, dtMs: number): void {
  for (let left = dtMs; left > 0; left -= SPRING_SUBSTEP_MS) {
    const dt = Math.min(left, SPRING_SUBSTEP_MS) / 1000
    const accel =
      ZOOM_SPRING_RATE ** 2 * (m.zoomTarget - m.zoom) - 2 * ZOOM_SPRING_RATE * m.zoomVelocity
    m.zoomVelocity += accel * dt
    m.zoom += m.zoomVelocity * dt
  }
  if (Math.abs(m.zoomTarget - m.zoom) < ZOOM_REST && Math.abs(m.zoomVelocity) < ZOOM_REST * 10) {
    m.zoom = m.zoomTarget
    m.zoomVelocity = 0
  }
}

function stepTurn(m: Motion, target: number, dtMs: number): void {
  if (m.held) return
  const delta = dtMs / TURN_DURATION_MS
  m.turn = target > m.turn ? Math.min(target, m.turn + delta) : Math.max(target, m.turn - delta)
}

const atRest = (m: Motion, target: number): boolean =>
  m.zoom === m.zoomTarget && (m.held || m.turn === target)

/** Where the chart is headed: the turn (0 history, 1 the single view) and the period index. */
export interface TurnTarget {
  turn: number
  zoom: number
}

/**
 * Drives the two animated values. Changing the target mid-flight retargets from the current
 * position: the turn rewinds along its timeline and the zoom spring keeps its velocity.
 */
export function useTurnMotion(goal: TurnTarget, options: TurnMotionOptions) {
  const { speed, instant, progress } = options
  const [initial] = useState<TurnState>(() => ({ turn: goal.turn, zoom: goal.zoom }))
  const motion = useRef<Motion>({
    ...initial,
    zoomVelocity: 0,
    zoomTarget: initial.zoom,
    held: false,
  })
  const [state, setState] = useState<TurnState>(initial)
  const [nudge, setNudge] = useState(0)

  // Runs before the driver below, so a cleared `progress` lets go of the turn before it restarts.
  const released = progress === undefined
  useEffect(() => {
    const m = motion.current
    if (progress === undefined) m.held = false
    else Object.assign(m, { turn: clamp01(progress), held: true })
  }, [progress])

  useEffect(() => {
    const m = motion.current
    m.zoomTarget = goal.zoom
    const target = goal.turn
    if (instant)
      Object.assign(m, { turn: m.held ? m.turn : target, zoom: m.zoomTarget, zoomVelocity: 0 })
    let last: number | null = null
    let frame = 0
    const tick = (now: number) => {
      const dt = Math.min(MAX_STEP_MS, last === null ? FIRST_STEP_MS : now - last) * speed
      last = now
      stepTurn(m, target, dt)
      stepZoom(m, dt)
      setState({ turn: m.turn, zoom: m.zoom })
      if (!atRest(m, target)) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [goal.turn, goal.zoom, speed, instant, nudge, released])

  const scrubTo = useCallback((turn: number) => {
    Object.assign(motion.current, { turn: clamp01(turn), held: true })
    setState({ turn: motion.current.turn, zoom: motion.current.zoom })
  }, [])

  const release = useCallback(() => {
    motion.current.held = false
    setNudge((n) => n + 1)
  }, [])

  const turn = progress === undefined ? state.turn : clamp01(progress)
  return { state: { turn, zoom: state.zoom }, scrubTo, release }
}
