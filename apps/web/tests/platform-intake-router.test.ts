import { describe, expect, it } from 'vitest'
import { createIntakeRouter } from '@/platform/intake'
import type { AppGateState } from '@learning-hub/core/platform-intake'

function setup(initial?: Partial<AppGateState>) {
  const gate: AppGateState = {
    locked: false,
    onboarding: false,
    signedIn: true,
    updating: false,
    ...initial,
  }
  const opened: string[] = []
  const logs: { outcome: string; reason: string; count?: number }[] = []
  let clock = 1_000
  const router = createIntakeRouter({
    navigate: (route) => opened.push(route),
    gate: () => gate,
    log: (entry) => logs.push(entry),
    now: () => clock,
  })
  return { gate, opened, logs, router, tick: (ms: number) => (clock += ms) }
}

describe('intake router', () => {
  it('opens a valid link', () => {
    const { router, opened } = setup()
    expect(router.handle('learninghub://planner')).toEqual({ status: 'opened', route: '/planner' })
    expect(opened).toEqual(['/planner'])
  })

  it('ignores a bad link, opens nothing and logs only the reason code', () => {
    const { router, opened, logs } = setup()
    expect(router.handle('learninghub://nope?token=abc')).toMatchObject({ status: 'ignored' })
    expect(opened).toEqual([])
    expect(logs).toEqual([{ outcome: 'rejected', reason: 'unknown_action' }])
    expect(JSON.stringify(logs)).not.toContain('abc')
  })

  it('holds a link while locked, shows nothing, and opens it after unlock', () => {
    const { router, opened, gate } = setup({ locked: true })
    expect(router.handle('learninghub://review')).toEqual({ status: 'held' })
    expect(opened).toEqual([])
    expect(router.releaseHeld()).toBeNull()
    gate.locked = false
    expect(router.releaseHeld()).toEqual({ status: 'opened', route: '/review' })
    expect(opened).toEqual(['/review'])
  })

  it('keeps only the latest held link and drops it when onboarding is abandoned', () => {
    const { router, opened, gate } = setup({ onboarding: true })
    router.handle('learninghub://planner')
    router.handle('learninghub://review')
    router.dropHeld()
    gate.onboarding = false
    expect(router.releaseHeld()).toBeNull()
    expect(opened).toEqual([])
  })

  it('expires a held link after five minutes', () => {
    const { router, gate, tick, opened } = setup({ locked: true })
    router.handle('learninghub://planner')
    tick(5 * 60 * 1000)
    gate.locked = false
    expect(router.releaseHeld()).toBeNull()
    expect(opened).toEqual([])
  })

  it('waits for sign-in on a link that needs an account', () => {
    const { router, gate, opened } = setup({ signedIn: false })
    expect(router.handle('learninghub://devices')).toEqual({ status: 'held' })
    gate.signedIn = true
    router.releaseHeld()
    expect(opened).toEqual(['/settings/devices'])
  })

  it('drops a flood silently and logs one row with the count once traffic settles', () => {
    const { router, opened, logs, tick } = setup()
    for (let i = 0; i < 25; i++) router.handle('learninghub://planner')
    expect(opened).toHaveLength(10)
    expect(logs).toEqual([])
    tick(1500)
    router.handle('learninghub://planner')
    expect(logs).toEqual([{ outcome: 'dropped', reason: 'rate_limited', count: 15 }])
    router.handle('learninghub://planner')
    expect(logs).toHaveLength(1)
  })
})
