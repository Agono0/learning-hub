/**
 * CAP-25 and CAP-26 over a stubbed chrome.permissions and chrome.storage: the manifest asks for
 * nothing but loopback, a click asks for one origin, two denials stop the ask for thirty days, the
 * list counts clips and removes one origin only, remove all keeps the app origin, and all sites needs
 * its confirmation.
 */
/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { APP_ORIGIN } from '@learning-hub/core/capture/access/grants'
import {
  loadAccess,
  optionRows,
  planSave,
  recordClip,
  removeAllSites,
  removeSite,
  requestSiteAccess,
  setAccessMode,
  type AccessStore,
  type PermissionsApi,
} from '../src/site-access'

const manifest = JSON.parse(readFileSync(join(__dirname, '../src/manifest.json'), 'utf8')) as {
  host_permissions: string[]
  optional_host_permissions: string[]
  options_page: string
}

function stubs(answer: boolean | boolean[] = true) {
  const data: Record<string, unknown> = {}
  const granted = new Set<string>()
  const answers = Array.isArray(answer) ? [...answer] : null
  const calls: { request: string[][]; remove: string[][] } = { request: [], remove: [] }
  const store: AccessStore = {
    get: async (keys) => Object.fromEntries(Object.entries(data).filter(([k]) => keys.includes(k))),
    set: async (items) => void Object.assign(data, items),
  }
  const permissions: PermissionsApi = {
    contains: async ({ origins }) => (origins ?? []).every((o) => granted.has(o)),
    request: async ({ origins }) => {
      calls.request.push(origins ?? [])
      const ok = answers ? (answers.shift() ?? false) : (answer as boolean)
      if (ok) for (const o of origins ?? []) granted.add(o)
      return ok
    },
    remove: async ({ origins }) => {
      calls.remove.push(origins ?? [])
      for (const o of origins ?? []) granted.delete(o)
      return true
    },
  }
  return { store, permissions, calls, data, granted }
}
const DAY = 24 * 60 * 60 * 1000

describe('the manifest (CAP-25 rule 1)', () => {
  it('asks for loopback at install and moves all sites to optional', () => {
    expect(manifest.host_permissions).toEqual(['http://127.0.0.1/*', 'http://localhost/*'])
    expect(manifest.optional_host_permissions).toEqual(['<all_urls>'])
    expect(manifest.options_page).toBe('options.html')
  })
})

describe('the access request (CAP-26)', () => {
  it('asks for one origin from a click, remembers it and lists it with a clip count', async () => {
    const s = stubs(true)
    const result = await requestSiteAccess({ ...s, now: 1000 }, { url: 'https://example.com/page' })
    expect(result).toEqual({ kind: 'granted', origin: 'https://example.com', remembered: true })
    expect(s.calls.request).toEqual([['https://example.com/*']])
    await recordClip(s.store, { url: 'https://example.com/page', incognito: false }, 2000)
    await recordClip(s.store, { url: 'https://example.com/other', incognito: false }, 3000)
    const rows = optionRows(await loadAccess(s.store))
    expect(rows).toEqual([
      { origin: 'https://example.com', grantedAt: 1000, lastClipAt: 3000, clips: 2 },
    ])
  })

  it('never asks from an install or a timer', async () => {
    const s = stubs(true)
    expect(
      await requestSiteAccess({ ...s, now: 1 }, { url: 'https://example.com' }, 'install'),
    ).toEqual({
      kind: 'unsupported',
    })
    expect(s.calls.request).toEqual([])
  })

  it('does not remember the site in active tab mode', async () => {
    const s = stubs(true)
    await setAccessMode(s, 'active-tab', false)
    const result = await requestSiteAccess({ ...s, now: 5 }, { url: 'https://example.com/a' })
    expect(result).toMatchObject({ kind: 'granted', remembered: false })
    expect(optionRows(await loadAccess(s.store))).toEqual([])
  })

  it('stops asking for thirty days after a second denial, then asks again', async () => {
    const s = stubs([false, false])
    const tab = { url: 'https://example.com/a' }
    const first = await requestSiteAccess({ ...s, now: 1000 }, tab)
    expect(first).toMatchObject({ kind: 'denied', suppressedNow: false })
    const second = await requestSiteAccess({ ...s, now: 2000 }, tab)
    expect(second).toMatchObject({ kind: 'denied', suppressedNow: true })
    expect(await planSave({ ...s, now: 3000 }, tab)).toMatchObject({ step: 'suppressed' })
    const blocked = await requestSiteAccess({ ...s, now: 3000 }, tab)
    expect(blocked).toEqual({
      kind: 'suppressed',
      origin: 'https://example.com',
      until: 2000 + 30 * DAY,
    })
    expect(s.calls.request).toHaveLength(2)
    expect(await planSave({ ...s, now: 2000 + 31 * DAY }, tab)).toEqual({
      step: 'ask',
      origin: 'https://example.com',
    })
  })

  it('plans a plain save when the site is already granted or the window is private', async () => {
    const s = stubs(true)
    await requestSiteAccess({ ...s, now: 1 }, { url: 'https://example.com/a' })
    expect(await planSave({ ...s, now: 2 }, { url: 'https://example.com/b' })).toMatchObject({
      step: 'save',
    })
    expect(await planSave({ ...s, now: 2 }, { url: 'https://x.org', incognito: true })).toEqual({
      step: 'save',
      origin: null,
      private: true,
    })
  })

  it('never asks about, remembers or counts a private window origin', async () => {
    const s = stubs(true)
    const result = await requestSiteAccess(
      { ...s, now: 1 },
      { url: 'https://secret.example/a', incognito: true },
    )
    expect(result).toEqual({ kind: 'private' })
    expect(s.calls.request).toEqual([])
    expect(await recordClip(s.store, { url: 'https://secret.example/a', incognito: true }, 2)).toBe(
      false,
    )
    expect(s.data.clipCounts).toBeUndefined()
  })
})

describe('the allow list (CAP-25)', () => {
  it('removing one revokes that origin only and touches no captured item', async () => {
    const s = stubs(true)
    await requestSiteAccess({ ...s, now: 1 }, { url: 'https://a.example/x' })
    await requestSiteAccess({ ...s, now: 2 }, { url: 'https://b.example/x' })
    const result = await removeSite(s, 'https://a.example')
    expect(result.removed).toBe('https://a.example')
    expect(s.calls.remove).toEqual([['https://a.example/*']])
    expect(optionRows(await loadAccess(s.store)).map((r) => r.origin)).toEqual([
      'https://b.example',
    ])
  })

  it('remove all keeps the app origin', async () => {
    const s = stubs(true)
    await requestSiteAccess({ ...s, now: 1 }, { url: 'https://a.example/x' })
    s.data.siteGrants = [
      ...(s.data.siteGrants as unknown[]),
      { origin: APP_ORIGIN, grantedAt: 0, source: 'remembered' },
    ]
    const result = await removeAllSites(s)
    expect(result).toEqual({ removed: 1, kept: APP_ORIGIN })
    expect(s.calls.remove).toEqual([['https://a.example/*']])
    expect((await loadAccess(s.store)).grants.map((g) => g.origin)).toEqual([APP_ORIGIN])
  })
})

describe('all sites (CAP-25)', () => {
  it('needs the confirmation first, then asks the browser for all sites', async () => {
    const s = stubs(true)
    expect(await setAccessMode(s, 'all-sites', false)).toEqual({ ok: false, mode: 'allow-list' })
    expect(s.calls.request).toEqual([])
    expect(await setAccessMode(s, 'all-sites', true)).toEqual({ ok: true, mode: 'all-sites' })
    expect(s.calls.request).toEqual([['<all_urls>']])
  })

  it('keeps the old mode when the browser refuses, and gives the grant back on narrowing', async () => {
    const refused = stubs(false)
    expect(await setAccessMode(refused, 'all-sites', true)).toEqual({
      ok: false,
      mode: 'allow-list',
    })
    const s = stubs(true)
    await setAccessMode(s, 'all-sites', true)
    await setAccessMode(s, 'allow-list', false)
    expect(s.calls.remove).toEqual([['<all_urls>']])
    expect((await loadAccess(s.store)).mode).toBe('allow-list')
  })
})
