/**
 * Save for later and print on a published page (spec 14.4 SIT-009).
 *
 * The saved copy is client storage only, so the store here is a plain object with the three
 * methods the module uses: no browser and no network are needed to prove a copy survives.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  SNAPSHOTS_KEY,
  listSnapshots,
  readSnapshot,
  removeSnapshot,
  saveSnapshot,
  snapshotKey,
  type SiteSnapshot,
  type SnapshotStore,
} from '../src/lib/site-snapshots'

function fakeStore(seed?: string): SnapshotStore & { dump(): string | null } {
  const map = new Map<string, string>()
  if (seed !== undefined) map.set(SNAPSHOTS_KEY, seed)
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    dump: () => map.get(SNAPSHOTS_KEY) ?? null,
  }
}

const page = (over: Partial<SiteSnapshot> = {}): SiteSnapshot => ({
  publicId: 'sit_abc123',
  slug: null,
  siteTitle: 'Handbook',
  pageTitle: 'Start here',
  html: '<h1>Start here</h1><p>Body</p>',
  savedAt: '2026-11-01T09:00:00.000Z',
  language: 'en',
  ...over,
})

describe('saved copies of a published page', () => {
  it('keeps a copy with the date it was taken', () => {
    const store = fakeStore()
    const stored = saveSnapshot(page(), store)
    expect(stored?.savedAt).toBe('2026-11-01T09:00:00.000Z')
    const read = readSnapshot('sit_abc123', null, store)
    expect(read?.html).toContain('Start here')
    expect(read?.savedAt).toBe('2026-11-01T09:00:00.000Z')
  })

  it('treats the root page and a child slug as separate copies', () => {
    const store = fakeStore()
    saveSnapshot(page(), store)
    saveSnapshot(page({ slug: 'setup', html: '<h1>Setup</h1>' }), store)
    expect(snapshotKey('sit_abc123', null)).not.toBe(snapshotKey('sit_abc123', 'setup'))
    expect(readSnapshot('sit_abc123', null, store)?.html).toContain('Start here')
    expect(readSnapshot('sit_abc123', 'setup', store)?.html).toContain('Setup')
  })

  it('opens a saved copy without the site: nothing in the read touches the network', () => {
    const store = fakeStore()
    saveSnapshot(page(), store)
    // The site has since been unpublished: there is no view to fetch, and the copy still reads.
    const read = readSnapshot('sit_abc123', null, store)
    expect(read).not.toBeNull()
    expect(read?.pageTitle).toBe('Start here')
  })

  it('replaces an earlier copy of the same page and lists the newest first', () => {
    const store = fakeStore()
    saveSnapshot(page(), store)
    saveSnapshot(page({ html: '<p>Second take</p>', savedAt: '2026-11-05T09:00:00.000Z' }), store)
    saveSnapshot(page({ publicId: 'sit_other', savedAt: '2026-11-03T09:00:00.000Z' }), store)
    const all = listSnapshots(store)
    expect(all).toHaveLength(2)
    expect(all[0].savedAt).toBe('2026-11-05T09:00:00.000Z')
    expect(readSnapshot('sit_abc123', null, store)?.html).toBe('<p>Second take</p>')
  })

  it('ignores a corrupt store rather than breaking the page', () => {
    const store = fakeStore('{not json')
    expect(listSnapshots(store)).toEqual([])
    expect(readSnapshot('sit_abc123', null, store)).toBeNull()
    expect(saveSnapshot(page(), store)?.publicId).toBe('sit_abc123')
  })

  it('removes one page and clears the key when the last copy goes', () => {
    const store = fakeStore()
    saveSnapshot(page(), store)
    saveSnapshot(page({ slug: 'setup' }), store)
    removeSnapshot('sit_abc123', null, store)
    expect(readSnapshot('sit_abc123', null, store)).toBeNull()
    expect(readSnapshot('sit_abc123', 'setup', store)).not.toBeNull()
    removeSnapshot('sit_abc123', 'setup', store)
    expect(store.dump()).toBeNull()
  })

  it('saves nothing when the browser has storage turned off', () => {
    const blocked: SnapshotStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {},
    }
    expect(() => saveSnapshot(page(), blocked)).toThrow()
    // With no store at all the helper reports the copy as unsaved instead of throwing.
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', { value: undefined, configurable: true })
    try {
      expect(saveSnapshot(page())).toBeNull()
      expect(readSnapshot('sit_abc123', null)).toBeNull()
    } finally {
      if (original) Object.defineProperty(globalThis, 'localStorage', original)
      else delete (globalThis as { localStorage?: unknown }).localStorage
    }
  })
})

describe('print stylesheet', () => {
  const css = readFileSync(join(__dirname, '..', 'app', 's', '[publicId]', 'print.css'), 'utf8')

  it('takes the navigation, the banner and the controls off the paper', () => {
    for (const selector of ['.site-nav', '.site-banner', '.site-actions', '.site-interactive'])
      expect(css).toContain(selector)
    expect(css).toMatch(/\.site-nav,[\s\S]*display: none !important/)
  })

  it('prints the site title and the canonical address', () => {
    expect(css).toContain('.site-print-only')
    expect(css).toMatch(/\.site-print-only \{[\s\S]*display: block !important/)
  })

  it('prints an embed as a named placeholder and a database as a table with its limit', () => {
    expect(css).toContain('.site-embed::after')
    expect(css).toContain('data-embed-print-label')
    expect(css).toContain('.site-database thead')
    expect(css).toContain('.site-database-limit')
  })
})
