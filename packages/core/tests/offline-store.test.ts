/** Reader-side offline cache and install queue (MKT-900, MKT-901). */
import { describe, expect, it } from 'vitest'
import {
  OFFLINE_DETAIL_PAGES,
  OFFLINE_MAX_AGE_MS,
  MAX_PENDING_INSTALLS,
  ageParts,
  cacheableResponse,
  cancelQueued,
  classifyInstallStatus,
  detailKey,
  forgetDetail,
  mergeResults,
  pendingFor,
  queueInstall,
  readDetail,
  recordDetail,
  responseVersion,
  settleStep,
  type QueuedInstall,
} from '../src/marketplace'

const NOW = Date.parse('2026-12-03T10:00:00Z')
const page = (id: string, extra: Record<string, unknown> = {}) => ({
  listing: { id, name: `Theme ${id}`, version: 3, installCount: 4210, ...extra },
  installed: null,
})

describe('detail cache', () => {
  it('strips install counts from the nested listing but keeps the rest', () => {
    const out = cacheableResponse(page('a', { reviews: [1], ratingCount: 9 })) as {
      listing: Record<string, unknown>
    }
    expect(out.listing).toEqual({ id: 'a', name: 'Theme a', version: 3 })
  })

  it('reads a recorded page back with its fetch time and no volatile fields', () => {
    const entries = recordDetail([], 'a', page('a'), NOW)
    const hit = readDetail(entries, 'a', NOW + 60_000)
    expect(hit?.fetchedAt).toBe(new Date(NOW).toISOString())
    expect(JSON.stringify(hit?.response)).not.toContain('installCount')
    expect(readDetail(entries, 'b', NOW)).toBeNull()
  })

  it('replaces an older copy of the same page instead of adding a second', () => {
    let entries = recordDetail([], 'a', page('a', { name: 'old' }), NOW)
    entries = recordDetail(entries, 'a', page('a', { name: 'new' }), NOW + 1000)
    expect(entries).toHaveLength(1)
    expect(JSON.stringify(entries[0].body)).toContain('new')
  })

  it('keeps the 30 newest pages and drops the oldest', () => {
    let entries: ReturnType<typeof recordDetail> = []
    for (let i = 0; i < OFFLINE_DETAIL_PAGES + 5; i++) {
      entries = recordDetail(entries, `t${i}`, page(`t${i}`), NOW + i * 1000)
    }
    expect(entries).toHaveLength(OFFLINE_DETAIL_PAGES)
    expect(entries.some((e) => e.key === detailKey('t0'))).toBe(false)
    expect(entries.some((e) => e.key === detailKey('t34'))).toBe(true)
  })

  it('does not serve a page older than seven days', () => {
    const entries = recordDetail([], 'a', page('a'), NOW)
    expect(readDetail(entries, 'a', NOW + OFFLINE_MAX_AGE_MS - 1)).not.toBeNull()
    expect(readDetail(entries, 'a', NOW + OFFLINE_MAX_AGE_MS + 1)).toBeNull()
  })

  it('counts Arabic text in UTF-8 bytes', () => {
    const entries = recordDetail([], 'a', page('a', { name: 'سمة' }), NOW)
    const text = JSON.stringify(entries[0].body)
    expect(entries[0].byteSize).toBeGreaterThan(text.length)
  })

  it('marks a read page as most recently used', () => {
    let entries = recordDetail([], 'a', page('a'), NOW)
    entries = recordDetail(entries, 'b', page('b'), NOW + 1000)
    const hit = readDetail(entries, 'a', NOW + 5000)!
    const a = hit.entries.find((e) => e.key === detailKey('a'))!
    expect(a.lastUsedAt).toBe(new Date(NOW + 5000).toISOString())
  })

  it('forgets a removed theme', () => {
    const entries = recordDetail([], 'a', page('a'), NOW)
    expect(forgetDetail(entries, 'a')).toEqual([])
  })

  it('says the age as a count and a unit', () => {
    const at = (ms: number) => new Date(NOW - ms).toISOString()
    expect(ageParts(at(5_000), NOW)).toEqual({ unit: 'minute', count: 1 })
    expect(ageParts(at(59 * 60_000), NOW)).toEqual({ unit: 'minute', count: 59 })
    expect(ageParts(at(3 * 3_600_000 + 1), NOW)).toEqual({ unit: 'hour', count: 3 })
    expect(ageParts(at(2 * 86_400_000 + 5), NOW)).toEqual({ unit: 'day', count: 2 })
    expect(ageParts(new Date(NOW + 9999).toISOString(), NOW)).toEqual({ unit: 'minute', count: 1 })
  })

  it('reads the version from a response as a string', () => {
    expect(responseVersion(page('a'))).toBe('3')
    expect(responseVersion(null)).toBeNull()
    expect(responseVersion({})).toBeNull()
  })
})

describe('install queue', () => {
  it('queues once per theme and version, and finds it again', () => {
    const first = queueInstall([], 'a', '3', NOW)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    const dup = queueInstall(first.queue, 'a', '3', NOW)
    expect(dup).toMatchObject({ ok: false, code: 'duplicate' })
    expect(pendingFor(first.queue, 'a')?.version).toBe('3')
    expect(pendingFor(first.queue, 'b')).toBeNull()
    const newer = queueInstall(first.queue, 'a', '4', NOW)
    expect(newer.ok).toBe(true)
  })

  it('refuses the eleventh pending install', () => {
    let queue: QueuedInstall[] = []
    for (let i = 0; i < MAX_PENDING_INSTALLS; i++) {
      const r = queueInstall(queue, `t${i}`, '1', NOW)
      if (r.ok) queue = r.queue
    }
    expect(queueInstall(queue, 'extra', '1', NOW)).toMatchObject({ ok: false, code: 'limit' })
    expect(cancelQueued(queue, 't0', '1')).toHaveLength(MAX_PENDING_INSTALLS - 1)
  })

  it('maps http answers to step outcomes', () => {
    expect(classifyInstallStatus(200)).toEqual({ kind: 'installed' })
    expect(classifyInstallStatus(null)).toEqual({ kind: 'retry' })
    expect(classifyInstallStatus(503)).toEqual({ kind: 'retry' })
    expect(classifyInstallStatus(429)).toEqual({ kind: 'retry' })
    expect(classifyInstallStatus(404)).toEqual({ kind: 'failed', reason: 'unavailable' })
    expect(classifyInstallStatus(409)).toEqual({ kind: 'failed', reason: 'version' })
    expect(classifyInstallStatus(400, 'integrity')).toEqual({ kind: 'failed', reason: 'integrity' })
  })

  it('settles steps in order and stops on a dropped network', () => {
    let queue: QueuedInstall[] = []
    for (const id of ['a', 'b', 'c']) {
      const r = queueInstall(queue, id, '1', NOW)
      if (r.ok) queue = r.queue
    }
    const a = settleStep(queue, 'a', '1', { kind: 'installed' })
    expect(a.result).toEqual({ themeId: 'a', version: '1', ok: true })
    expect(a.queue.map((q) => q.themeId)).toEqual(['b', 'c'])
    const b = settleStep(a.queue, 'b', '1', { kind: 'failed', reason: 'unavailable' })
    expect(b.result).toEqual({ themeId: 'b', version: '1', ok: false, reason: 'unavailable' })
    expect(b.queue.map((q) => q.themeId)).toEqual(['c'])
    const c = settleStep(b.queue, 'c', '1', { kind: 'retry' })
    expect(c.stop).toBe(true)
    expect(c.result).toBeNull()
    expect(c.queue.map((q) => q.themeId)).toEqual(['c'])
  })

  it('treats an already installed item as done, not as a failure', () => {
    const q = queueInstall([], 'a', '1', NOW)
    if (!q.ok) throw new Error('queue')
    const s = settleStep(q.queue, 'a', '1', { kind: 'already' })
    expect(s.result?.ok).toBe(true)
    expect(s.queue).toEqual([])
  })

  it('merges results, replacing the same item and capping the list', () => {
    const old = [{ themeId: 'a', version: '1', ok: false, reason: 'unavailable' as const }]
    const merged = mergeResults(old, [{ themeId: 'a', version: '1', ok: true }])
    expect(merged).toEqual([{ themeId: 'a', version: '1', ok: true }])
    expect(mergeResults(old, [])).toEqual(old)
    const many = Array.from({ length: 30 }, (_, i) => ({
      themeId: `t${i}`,
      version: '1',
      ok: true,
    }))
    expect(mergeResults([], many)).toHaveLength(20)
  })
})
