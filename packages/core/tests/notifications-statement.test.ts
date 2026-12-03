/** What do not disturb does not do (AMB-3206). */
import { describe, expect, it } from 'vitest'
import {
  DND_STATEMENT,
  PROHIBITED_CLAIMS,
  callsDeviceNotificationApi,
  requestsDevicePermission,
  whereShown,
  wordingCheck,
} from '../src/notifications/dnd-statement'

describe('AMB-3206 do not disturb statement', () => {
  it('says the app quiets only itself', () => {
    expect(DND_STATEMENT).toMatch(/this app only/i)
    expect(DND_STATEMENT).toMatch(/own settings/i)
  })

  it('makes no distraction free claim', () => {
    expect(PROHIBITED_CLAIMS).toContain('distraction free')
    expect(wordingCheck('A distraction free session.').clean).toBe(false)
    expect(wordingCheck('A session that blocks other apps.').clean).toBe(false)
    expect(wordingCheck(DND_STATEMENT).clean).toBe(true)
  })

  it('never asks for device notification permission and calls no device API', () => {
    expect(requestsDevicePermission()).toBe(false)
    expect(callsDeviceNotificationApi()).toBe(false)
  })

  it('appears once, in the start screen help', () => {
    expect(whereShown()).toBe('start-screen-help')
  })
})
