/** Offline status honesty (spec 08 file 23, AMB-2306). */
import { describe, expect, it } from 'vitest'
import {
  RECONNECT_LINE_SECONDS,
  interruptOnDrop,
  reconnectLineVisible,
  statusSentToServer,
  statusText,
  statusVisible,
} from '../src/focus/offline/status-line'

describe('the four states', () => {
  it('names each state plainly, with a pending count while syncing', () => {
    expect(statusText({ kind: 'online' })).toBe('Online.')
    expect(statusText({ kind: 'offline' })).toBe('Offline, changes will sync.')
    expect(statusText({ kind: 'reconnecting' })).toBe('Reconnecting.')
    expect(statusText({ kind: 'syncing', pending: 1 })).toBe('Syncing 1 item.')
    expect(statusText({ kind: 'syncing', pending: 4 })).toBe('Syncing 4 items.')
  })

  it('never uses network error wording', () => {
    for (const status of [{ kind: 'offline' as const }, { kind: 'reconnecting' as const }]) {
      expect(statusText(status)).not.toMatch(/network error|connection lost/i)
    }
  })
})

describe('where it shows', () => {
  it('appears once per screen and never in shared space mode', () => {
    expect(statusVisible(false)).toBe(true)
    expect(statusVisible(true)).toBe(false)
  })

  it('never interrupts a session when the connection drops', () => {
    expect(interruptOnDrop()).toEqual({ toast: false, sound: false, modal: false })
  })

  it('shows the reconnect line for five seconds', () => {
    expect(RECONNECT_LINE_SECONDS).toBe(5)
    expect(reconnectLineVisible(0)).toBe(true)
    expect(reconnectLineVisible(4)).toBe(true)
    expect(reconnectLineVisible(5)).toBe(false)
  })

  it('never sends connection status anywhere', () => {
    expect(statusSentToServer()).toBe(false)
  })
})
