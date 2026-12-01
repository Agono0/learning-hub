import { describe, expect, it } from 'vitest'
import {
  LOCK_SURFACE_UNAVAILABLE_KEY,
  lockSurfaceModel,
  surfaceSurvivesSession,
} from '../src/shell/lock-surface'
import type { LockSurfaceRequest } from '../src/shell/lock-surface'

const base: LockSurfaceRequest = {
  remainingMs: 600_000,
  state: 'running',
  focusLock: false,
  showTask: false,
  taskTitle: 'Read chapter four',
  platformAvailable: true,
}

describe('lock screen session surface (AMB-1002)', () => {
  it('hides the task title by default and shows pause and stop', () => {
    const model = lockSurfaceModel(base)
    expect(model.visible).toBe(true)
    expect(model.taskTitle).toBeNull()
    expect(model.actions).toEqual(['pause', 'stop'])
    expect(model.noticeOnNextOpen).toBeNull()
    expect(lockSurfaceModel({ ...base, showTask: true }).taskTitle).toBe('Read chapter four')
  })

  it('offers resume while paused', () => {
    expect(lockSurfaceModel({ ...base, state: 'paused' }).actions).toEqual(['resume', 'stop'])
  })

  it('cannot stop a focus lock session from the lock screen', () => {
    const model = lockSurfaceModel({ ...base, focusLock: true })
    expect(model.visible).toBe(true)
    expect(model.actions).toEqual([])
    expect(model.actions).not.toContain('stop')
  })

  it('disappears when the session ends and never lingers', () => {
    const model = lockSurfaceModel({ ...base, state: 'ended' })
    expect(model.visible).toBe(false)
    expect(model.actions).toEqual([])
    expect(model.taskTitle).toBeNull()
    expect(surfaceSurvivesSession()).toBe(false)
  })

  it('degrades to a notice when the platform has no surface', () => {
    const model = lockSurfaceModel({ ...base, platformAvailable: false })
    expect(model.visible).toBe(false)
    expect(model.noticeOnNextOpen).toBe(LOCK_SURFACE_UNAVAILABLE_KEY)
  })
})
