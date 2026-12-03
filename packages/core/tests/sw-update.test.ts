import { describe, expect, it } from 'vitest'
import {
  CACHE_PREFIX,
  SKIP_WAITING,
  canReloadNow,
  cachesToDelete,
  decideUpdate,
  registrationRow,
  skipWaitingMessage,
  updateAnnouncement,
} from '../src/platform/sw-update'

const idle = { dirtyDraft: false, readingSessionOpen: false }

describe('service worker update', () => {
  it('shows the banner when a worker is waiting', () => {
    const decision = decideUpdate({ waiting: true }, idle)
    expect(decision.banner).toBe(true)
    expect(decision.bannerKey).toBe('pws.update.ready')
  })

  it('never reloads by itself, even with nothing in flight', () => {
    expect(decideUpdate({ waiting: true }, idle).autoReload).toBe(false)
    expect(canReloadNow(idle)).toBe(true)
  })

  it('defers the reload over a dirty draft or an open reading session', () => {
    expect(
      decideUpdate({ waiting: true }, { dirtyDraft: true, readingSessionOpen: false })
        .reloadDeferred,
    ).toBe(true)
    expect(
      decideUpdate({ waiting: true }, { dirtyDraft: false, readingSessionOpen: true })
        .reloadDeferred,
    ).toBe(true)
    expect(canReloadNow({ dirtyDraft: true, readingSessionOpen: false })).toBe(false)
    expect(canReloadNow({ dirtyDraft: false, readingSessionOpen: true })).toBe(false)
  })

  it('says nothing when no worker is waiting', () => {
    expect(decideUpdate({ waiting: false }, idle).banner).toBe(false)
    expect(updateAnnouncement({ waiting: false })).toBeUndefined()
  })

  it('posts the message the worker waits for', () => {
    expect(skipWaitingMessage()).toEqual({ type: SKIP_WAITING })
  })

  it('deletes every cache that does not belong to the current version', () => {
    // Built from the constant, not from a literal: the point of this case is the
    // rule, and a hardcoded version turns every bump into a false failure.
    const names = [
      `${CACHE_PREFIX}-static`,
      `${CACHE_PREFIX}-pages`,
      'lh-sw-v0-static',
      'other-cache',
    ]
    expect(cachesToDelete(names)).toEqual(['lh-sw-v0-static', 'other-cache'])
    expect(cachesToDelete(names, CACHE_PREFIX)).toHaveLength(2)
    // A cache from another version is deletable, whichever version it is.
    expect(cachesToDelete(['lh-sw-v0-static'], CACHE_PREFIX)).toEqual(['lh-sw-v0-static'])
  })

  it('surfaces a failed registration in settings, not only in the console', () => {
    const row = registrationRow({ waiting: false, registrationFailed: true })
    expect(row.ok).toBe(false)
    expect(row.statusKey).toBe('pws.registration.failed')
  })

  it('names the waiting state and the version in the settings row', () => {
    expect(registrationRow({ waiting: true, activeVersion: 'lh-sw-v1' })).toEqual({
      ok: true,
      statusKey: 'pws.registration.waiting',
      versionLabel: 'lh-sw-v1',
    })
  })

  it('announces once per waiting worker', () => {
    expect(updateAnnouncement({ waiting: true })).toBe('pws.update.announced')
  })
})
