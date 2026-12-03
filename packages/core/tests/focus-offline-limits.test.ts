/** What offline mode cannot do (spec 08 file 23, AMB-2304). */
import { describe, expect, it } from 'vitest'
import {
  NEEDS_NETWORK,
  actionState,
  attemptWhileOffline,
  enabledAfterReconnect,
  helpText,
  queuedIsDone,
  statementsPerScreen,
} from '../src/focus/offline/limits'

describe('the actions that need a connection', () => {
  it('lists joining a room, handoff, link import and theme fetch', () => {
    expect([...NEEDS_NETWORK]).toEqual([
      'join-room',
      'device-handoff',
      'scene-import-link',
      'theme-fetch',
    ])
  })

  it('disables them with one line and never hides them', () => {
    const state = actionState('join-room', false)
    expect(state.visible).toBe(true)
    expect(state.enabled).toBe(false)
    expect(state.reason).toBe('This needs a connection.')
    expect(actionState('join-room', true).enabled).toBe(true)
  })

  it('does not attempt the network while offline', () => {
    expect(attemptWhileOffline('device-handoff')).toEqual({ attempted: false, disabled: true })
  })
})

describe('honesty', () => {
  it('states the offline state once per screen and turns actions on at reconnect', () => {
    expect(statementsPerScreen()).toBe(1)
    expect(enabledAfterReconnect()).toBe(true)
  })

  it('never calls a queued action done', () => {
    expect(queuedIsDone()).toBe(false)
  })

  it('lists the unavailable actions in the help text', () => {
    const text = helpText()
    for (const action of NEEDS_NETWORK) expect(text).toContain(action.replace(/-/g, ' '))
  })
})
