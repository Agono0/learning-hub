import { describe, expect, it } from 'vitest'
import { leaveYoungMode, memberNoticeOnce } from '../src/young/leave'

const on = { youngMode: true, supervisorId: 'u1' }

describe('leaving young members mode (COL-905)', () => {
  it('refuses a non-owner', () => {
    const r = leaveYoungMode({
      actorId: 'u2', actorRole: 'editor', confirmed: true, restoreSettings: false, current: on, now: 9,
    })
    expect(r).toEqual({ ok: false, reason: 'owner_only' })
  })

  it('requires the confirm step', () => {
    const r = leaveYoungMode({
      actorId: 'u1', actorRole: 'owner', confirmed: false, restoreSettings: false, current: on, now: 9,
    })
    expect(r).toEqual({ ok: false, reason: 'confirm_required' })
  })

  it('turns the mode off, deletes nothing, and keeps the supervisor on record', () => {
    const r = leaveYoungMode({
      actorId: 'u1', actorRole: 'owner', confirmed: true, restoreSettings: false, current: on, now: 9,
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.next).toEqual({ youngMode: false, supervisorId: 'u1' })
    expect(r.deletedCount).toBe(0)
    expect(r.restoredSettings).toEqual({})
    expect(r.logEntry).toEqual({ action: 'young_mode.off', actorId: 'u1', at: 9 })
  })

  it('restores the changed defaults only when the owner chose it', () => {
    const r = leaveYoungMode({
      actorId: 'u1', actorRole: 'owner', confirmed: true, restoreSettings: true, current: on, now: 9,
    })
    if (!r.ok) throw new Error('setup')
    expect(r.becomesAllowed).toHaveLength(5)
    expect(r.restoredSettings.directMessages).toBe('false')
    expect(r.restoredSettings.nameDisplay).toBe('first_name')
  })

  it('tells members once', () => {
    const first = memberNoticeOnce({ told: false })
    expect(first.notify).toBe(true)
    expect(first.state.told).toBe(true)
    expect(memberNoticeOnce({ told: true }).notify).toBe(false)
  })
})
