import { describe, expect, it } from 'vitest'
import {
  IMMEDIATE_LOCK_EVENTS,
  IDLE_MAX_MS,
  IDLE_MIN_MS,
  RELOCK_LIMITS,
  TASK_STEP_LIMIT_MS,
  lockOnDemand,
  missedEventBackstop,
  openMark,
  relockLimits,
  taskPause,
  workspaceIdleCap,
} from '../src/private-vault'

describe('lock on demand', () => {
  it('clears the key before it returns and offers no widget lock', () => {
    const lock = lockOnDemand({ unsavedEdits: false })
    expect(lock.keyClearedBeforeReturn).toBe(true)
    expect(lock.shortcutNeedsNoUnlock).toBe(true)
    expect(lock.savedACiphertextDraft).toBe(false)
    expect(lock.offersAWidgetLock).toBe(false)
    expect(lockOnDemand({ unsavedEdits: true }).savedACiphertextDraft).toBe(true)
  })
})

describe('task pause', () => {
  it('pauses a task at the step limit and names it', () => {
    const fresh = taskPause({ stepStartedMono: 0, nowMono: 1000 })
    expect(fresh.paused).toBe(false)
    expect(fresh.namesTheTask).toBe(false)
    const paused = taskPause({ stepStartedMono: 0, nowMono: TASK_STEP_LIMIT_MS })
    expect(paused.paused).toBe(true)
    expect(paused.releasesTheKeyAtTheSafePoint).toBe(true)
    expect(paused.namesTheTask).toBe(true)
    expect(paused.resumesOnlyWhenThePersonDoes).toBe(true)
  })
})

describe('device events', () => {
  it('locks at once on the listed events and the idle timer is the backstop', () => {
    expect(IMMEDIATE_LOCK_EVENTS).toEqual(['device_sleep', 'user_switch', 'manual'])
    const backstop = missedEventBackstop()
    expect(backstop.coveredByIdle).toBe(true)
    expect(backstop.listedInSettings).toBe(true)
  })
})

describe('open mark', () => {
  it('shows while a key is in memory and never when locked', () => {
    const open = openMark({ keyInMemory: true })
    expect(open.shown).toBe(true)
    expect(open.hasATextLabel).toBe(true)
    expect(open.shownWhenLocked).toBe(false)
    expect(openMark({ keyInMemory: false }).shown).toBe(false)
  })
})

describe('workspace idle cap', () => {
  it('caps a member choice at the workspace maximum', () => {
    const capped = workspaceIdleCap({ choiceMs: 10 * 60_000, workspaceMaxMs: 5 * 60_000 })
    expect(capped.effectiveMs).toBe(5 * 60_000)
    expect(capped.shorterAlwaysAllowed).toBe(true)
    expect(capped.ownerSeesTheIdleState).toBe(false)
  })

  it('keeps the choice when the workspace sets no maximum', () => {
    expect(workspaceIdleCap({ choiceMs: 10 * 60_000, workspaceMaxMs: null }).effectiveMs).toBe(
      10 * 60_000,
    )
  })

  it('stays inside the product range', () => {
    expect(workspaceIdleCap({ choiceMs: 1000, workspaceMaxMs: null }).effectiveMs).toBe(IDLE_MIN_MS)
    expect(workspaceIdleCap({ choiceMs: 10 * 60 * 60_000, workspaceMaxMs: null }).effectiveMs).toBe(
      IDLE_MAX_MS,
    )
    expect(workspaceIdleCap({ choiceMs: 10 * 60_000, workspaceMaxMs: 1000 }).effectiveMs).toBe(
      IDLE_MIN_MS,
    )
  })
})

describe('relock limits', () => {
  it('states the six things locking cannot promise', () => {
    expect(relockLimits()).toEqual(RELOCK_LIMITS)
    expect(RELOCK_LIMITS.length).toBe(6)
  })
})
