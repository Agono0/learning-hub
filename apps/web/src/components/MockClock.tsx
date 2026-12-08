'use client'
/**
 * The countdown on a timed mock paper. It owns its own one-second tick: the page keeps `startedAt`
 * as a plain number, so nothing else re-renders it while a learner sits still, and a clock that
 * reads `Date.now()` during render only moves when something else happens to render. The digits come
 * from `formatAppElapsed` with `padMinutes: false`, the same shape the exam sitting shows (no
 * `m:60`, no `0:60`) and the reader's numerals rather than Latin ones.
 */
import { useEffect, useState } from 'react'
import { formatAppElapsed } from '@/lib/format'

/**
 * Milliseconds left on a paper of `limitMinutes` that started at `startedAt`, never below zero.
 * Exported for apps/web/tests/dom/mock-clock.test.tsx, which unit-tests the clamp edges; nothing in
 * production imports it.
 * @public
 */
export function mockRemainingMs(limitMinutes: number, startedAt: number, now: number): number {
  return Math.max(0, Math.round(limitMinutes * 60_000) - Math.max(0, now - startedAt))
}

/** Two minutes or less are left (the warning tone). Internal to the clock; nothing imports it. */
const MOCK_LOW_MS = 120_000

export function MockClock({
  limitMinutes,
  startedAt,
  className = '',
}: {
  limitMinutes: number
  startedAt: number
  className?: string
}) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const left = mockRemainingMs(limitMinutes, startedAt, now)
  return (
    <div
      className={`font-mono text-lg ${left <= MOCK_LOW_MS ? 'text-danger-text' : ''} ${className}`.trim()}
      data-testid="mock-clock"
    >
      {formatAppElapsed(Math.ceil(left / 1000), { padMinutes: false })}
    </div>
  )
}
