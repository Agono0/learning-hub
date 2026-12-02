import { describe, expect, it } from 'vitest'
import {
  BACKOFF_MAX_MS,
  EDITOR_CAP,
  SessionRegistry,
  VIEWER_CAP,
  reconnectDelay,
  type JoinInput,
} from '../src/collaborative/session'

function makeRegistry(start = 1_000_000) {
  let n = 0
  const clock = { now: start }
  const registry = new SessionRegistry({ makeId: () => `s${++n}`, now: () => clock.now })
  return { registry, clock }
}

function input(clock: { now: number }, overrides: Partial<JoinInput> = {}): JoinInput {
  return {
    pageId: 'page-1',
    userId: 'user-1',
    deviceId: 'device-1',
    tabId: 'tab-1',
    signedAt: clock.now - 1_000,
    now: clock.now,
    canRead: true,
    canEdit: true,
    ...overrides,
  }
}

describe('SessionRegistry join', () => {
  it('admits an editor', () => {
    const { registry, clock } = makeRegistry()
    const r = registry.join(input(clock))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.session.mode).toBe('edit')
      expect(r.session.phase).toBe('live')
      expect(r.session.editorSlot).toBe(true)
      expect(r.reused).toBe(false)
    }
  })

  it('rejects a request signed outside the 5 minute window', () => {
    const { registry, clock } = makeRegistry()
    const r = registry.join(input(clock, { signedAt: clock.now - 5 * 60_000 - 1 }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.code).toBe('signature_expired')
  })

  it('accepts a request signed exactly at the window edge', () => {
    const { registry, clock } = makeRegistry()
    const r = registry.join(input(clock, { signedAt: clock.now - 5 * 60_000 }))
    expect(r.ok).toBe(true)
  })

  it('rejects a page the user cannot read', () => {
    const { registry, clock } = makeRegistry()
    const r = registry.join(input(clock, { canRead: false }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.code).toBe('page_forbidden')
  })

  it('rejects an archived page', () => {
    const { registry, clock } = makeRegistry()
    const r = registry.join(input(clock, { archived: true }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.code).toBe('page_archived')
  })

  it('admits a read-only viewer', () => {
    const { registry, clock } = makeRegistry()
    const r = registry.join(input(clock, { canEdit: false }))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.session.mode).toBe('read-only')
      expect(r.session.editorSlot).toBe(false)
    }
  })

  it('joins the 21st editor read-only with a reason', () => {
    const { registry, clock } = makeRegistry()
    for (let i = 0; i < EDITOR_CAP; i++) {
      const r = registry.join(input(clock, { userId: `u${i}`, tabId: `t${i}` }))
      expect(r.ok).toBe(true)
    }
    const r = registry.join(input(clock, { userId: 'u-extra', tabId: 't-extra' }))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.session.mode).toBe('read-only')
      expect(r.reason).toMatch(/full for editors/)
    }
  })

  it('rejects a join over the viewer cap', () => {
    const { registry, clock } = makeRegistry()
    for (let i = 0; i < VIEWER_CAP; i++) {
      registry.join(input(clock, { userId: `v${i}`, tabId: `tv${i}`, canEdit: false }))
    }
    const r = registry.join(input(clock, { userId: 'v-extra', tabId: 'tv-extra', canEdit: false }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.code).toBe('session_full_readonly')
  })
})

describe('SessionRegistry reconnect', () => {
  it('reuses the session id and colour within 60 s', () => {
    const { registry, clock } = makeRegistry()
    const first = registry.join(input(clock))
    expect(first.ok).toBe(true)
    if (!first.ok) return
    clock.now += 50_000
    const again = registry.join(input(clock))
    expect(again.ok).toBe(true)
    if (!again.ok) return
    expect(again.reused).toBe(true)
    expect(again.session.sessionId).toBe(first.session.sessionId)
    expect(again.session.color).toBe(first.session.color)
  })

  it('starts a new session id after 60 s', () => {
    const { registry, clock } = makeRegistry()
    const first = registry.join(input(clock))
    expect(first.ok).toBe(true)
    if (!first.ok) return
    clock.now += 61_000
    const again = registry.join(input(clock))
    expect(again.ok).toBe(true)
    if (!again.ok) return
    expect(again.reused).toBe(false)
    expect(again.session.sessionId).not.toBe(first.session.sessionId)
  })

  it('replaces a stale row for the same tab so it cannot hold two editor slots', () => {
    const { registry, clock } = makeRegistry()
    registry.join(input(clock))
    clock.now += 61_000
    registry.join(input(clock))
    expect(registry.editorCount()).toBe(1)
    expect(registry.list()).toHaveLength(1)
  })

  it('keeps a read-only session read-only after a heartbeat', () => {
    const { registry, clock } = makeRegistry()
    const r = registry.join(input(clock, { canEdit: false }))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    clock.now += 10_000
    const beat = registry.heartbeat(r.session.sessionId)
    expect(beat?.phase).toBe('read-only')
  })

  it('moves a dropped session to reconnecting and back on heartbeat', () => {
    const { registry, clock } = makeRegistry()
    const r = registry.join(input(clock))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    registry.drop(r.session.sessionId)
    expect(registry.get(r.session.sessionId)?.phase).toBe('reconnecting')
    clock.now += 10_000
    const beat = registry.heartbeat(r.session.sessionId)
    expect(beat?.phase).toBe('live')
  })
})

describe('SessionRegistry permission and expiry', () => {
  it('downgrades an editor to read-only and frees the slot', () => {
    const { registry, clock } = makeRegistry()
    const r = registry.join(input(clock))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const changed = registry.setPermission('user-1', false)
    expect(changed).toHaveLength(1)
    expect(changed[0]?.mode).toBe('read-only')
    expect(changed[0]?.editorSlot).toBe(false)
    expect(registry.editorCount()).toBe(0)
  })

  it('does not upgrade on its own', () => {
    const { registry, clock } = makeRegistry()
    registry.join(input(clock, { canEdit: false }))
    const changed = registry.setPermission('user-1', true)
    expect(changed).toHaveLength(0)
    expect(registry.editorCount()).toBe(0)
  })

  it('expires a session after 60 s without a heartbeat', () => {
    const { registry, clock } = makeRegistry()
    const r = registry.join(input(clock))
    expect(r.ok).toBe(true)
    clock.now += 60_001
    const expired = registry.expire()
    expect(expired).toHaveLength(1)
    expect(registry.editorCount()).toBe(0)
  })

  it('keeps a session alive with a heartbeat', () => {
    const { registry, clock } = makeRegistry()
    const r = registry.join(input(clock))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    clock.now += 50_000
    registry.heartbeat(r.session.sessionId)
    clock.now += 50_000
    expect(registry.expire()).toHaveLength(0)
    expect(registry.editorCount()).toBe(1)
  })
})

describe('SessionRegistry ids and colours', () => {
  it('never reuses an id', () => {
    let n = 0
    const ids = ['a', 'a', 'b']
    const registry = new SessionRegistry({ makeId: () => ids[n++] ?? `x${n}`, now: () => 0 })
    const first = registry.join(input({ now: 0 }))
    const second = registry.join(input({ now: 0 }, { userId: 'u2', tabId: 't2' }))
    expect(first.ok && first.session.sessionId).toBe('a')
    expect(second.ok && second.session.sessionId).toBe('b')
  })

  it('gives two people different colours', () => {
    const { registry, clock } = makeRegistry()
    const a = registry.join(input(clock))
    const b = registry.join(input(clock, { userId: 'user-2', tabId: 'tab-2' }))
    expect(a.ok && b.ok).toBe(true)
    if (a.ok && b.ok) expect(a.session.color).not.toBe(b.session.color)
  })

  it('lists sessions in join order', () => {
    const { registry, clock } = makeRegistry()
    registry.join(input(clock, { userId: 'a', tabId: 'ta' }))
    clock.now += 1_000
    registry.join(input(clock, { userId: 'b', tabId: 'tb' }))
    expect(registry.list().map((s) => s.userId)).toEqual(['a', 'b'])
  })
})

describe('reconnectDelay', () => {
  it('starts between 0.5 s and 1 s', () => {
    const d = reconnectDelay(0, () => 0)
    expect(d).toBeGreaterThanOrEqual(500)
    expect(d).toBeLessThanOrEqual(1_000)
  })

  it('doubles per attempt', () => {
    expect(reconnectDelay(1, () => 0)).toBe(1_000)
    expect(reconnectDelay(2, () => 0)).toBe(2_000)
    expect(reconnectDelay(3, () => 0)).toBe(4_000)
  })

  it('never exceeds 30 s', () => {
    expect(reconnectDelay(20, () => 1)).toBe(BACKOFF_MAX_MS)
    expect(reconnectDelay(20, () => 0)).toBe(15_000)
  })
})
