/**
 * VTB-410: publishing a template release creates and hosts an invite-visible template channel
 * once, then publishes later releases as new channel versions into the same channel.
 */
import { W } from './helpers/template-words'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseTemplateDocument } from '@learning-hub/core/template-doc'
import { publishTemplateRelease } from '../src/lib/template-publish'

const id = (c: string) => c.repeat(21)
const R = id('r')
const A = id('a')
const doc = (text: string) => {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't1',
    title: 'My template',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [A] },
      [A]: { id: A, kind: 'text', props: { text }, lock: 'input' },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  })
  if (!r.ok) throw new Error('bad doc')
  return r.doc
}
const release = (version: string, text: string) => ({
  version,
  createdAt: 1000,
  hash: 'h',
  doc: doc(text),
})

const localStore = new Map<string, string>()
vi.stubGlobal('window', {
  localStorage: {
    getItem: (k: string) => localStore.get(k) ?? null,
    setItem: (k: string, v: string) => void localStore.set(k, v),
  },
  location: { origin: 'http://localhost' },
  // transport.ts announces reachability on window after every request (#1364).
  dispatchEvent: () => true,
})

function stubShareRoute() {
  const calls: Record<string, unknown>[] = []
  let currentVersion = 0
  const f = async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>
    calls.push(body)
    const json = (v: unknown, status = 200) =>
      new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } })
    if (body.action === 'create')
      return json({ manifest: { channelId: body.channelId, type: body.type, currentVersion: 1 } })
    if (body.action === 'host') return json({ ok: true })
    if (body.action === 'host-publish') {
      currentVersion += 1
      return json({ ok: true, manifest: { currentVersion: 1 + currentVersion } })
    }
    return json({ error: 'unknown action' }, 400)
  }
  return { calls, f: f as typeof fetch }
}

beforeEach(() => {
  localStore.clear()
})

describe('publishTemplateRelease', () => {
  it('creates and hosts an invite channel on the first publish, then publishes versions', async () => {
    const server = stubShareRoute()
    vi.stubGlobal('fetch', server.f)
    const first = await publishTemplateRelease(release('1.0.0', 'a'), {
      authorHandle: 'creator',
      changelog: 'First',
    })
    expect(first.ok).toBe(true)
    if (first.ok) {
      expect(first.created).toBe(true)
      expect(first.version).toBe(1)
      expect(first.channelId).toMatch(/^my-template-/)
    }
    const create = server.calls[0]
    expect(create.action).toBe('create')
    expect(create.type).toBe('template')
    expect(create.visibility).toBe('invite')
    const items = create.items as { id: string }[]
    expect(items.map((i) => i.id)).toEqual(['document', 'page:p'])
    expect(server.calls[1].action).toBe('host')

    const second = await publishTemplateRelease(release('1.1.0', 'b'), {
      authorHandle: 'creator',
    })
    expect(second.ok).toBe(true)
    if (second.ok) {
      expect(second.created).toBe(false)
      expect(second.channelId).toBe(first.ok ? first.channelId : '')
      expect(second.version).toBe(2)
    }
    expect(server.calls[2].action).toBe('host-publish')
    expect(server.calls[2].channelId).toBe(server.calls[0].channelId)
  })

  it('refuses without a handle and when a page is over the item cap', async () => {
    vi.stubGlobal('fetch', stubShareRoute().f)
    const noHandle = await publishTemplateRelease(release('1.0.0', 'a'), { authorHandle: ' ' })
    expect(noHandle.ok).toBe(false)
    const big = await publishTemplateRelease(release('1.0.0', 'x'.repeat(1024 * 1024)), {
      authorHandle: 'creator',
    })
    expect(big.ok).toBe(false)
    if (!big.ok) expect(big.message).toContain('maxItemContentBytes')
  })

  it('sends the visibility and the link confirmation with a later release, and remembers it', async () => {
    const server = stubShareRoute()
    vi.stubGlobal('fetch', server.f)
    await publishTemplateRelease(release('1.0.0', 'a'), { authorHandle: 'creator' })
    const second = await publishTemplateRelease(release('1.1.0', 'b'), {
      authorHandle: 'creator',
      visibility: W.link,
      linkConfirmed: true,
    })
    expect(second.ok).toBe(true)
    const call = server.calls[2]
    expect(call.action).toBe('host-publish')
    expect(call.visibility).toBe(W.link)
    expect(call.linkConfirmed).toBe(true)
    const { readTemplateVisibility } = await import('../src/lib/template-publish')
    expect(readTemplateVisibility('t1')).toBe(W.link)
  })
})
