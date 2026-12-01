/**
 * VTB-400 / VTB-450 / VTB-510: the template store routes — drafts, immutable releases,
 * installed copies, the one-transaction update apply, and the update history.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-vtb-api-')), 't.db')

const id = (c: string) => c.repeat(21)
const R = id('r')
const A = id('a')
const doc = (text: string, over: Record<string, unknown> = {}) => ({
  schema: 1,
  templateId: 't1',
  title: 'Template one',
  pages: [{ id: 'p', title: 'P', root: R }],
  nodes: {
    [R]: { id: R, kind: 'stack', children: [A] },
    [A]: { id: A, kind: 'text', props: { text }, lock: 'input' },
  },
  breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  ...over,
})

type Routes = {
  drafts: typeof import('../src/server/handlers/templates/drafts/route')
  releases: typeof import('../src/server/handlers/templates/releases/route')
  installs: typeof import('../src/server/handlers/templates/installs/route')
  apply: typeof import('../src/server/handlers/templates/installs/apply/route')
  updates: typeof import('../src/server/handlers/templates/installs/updates/route')
}
let routes: Routes

const call = (
  handler: (r: Request) => Promise<Response>,
  method: string,
  url: string,
  body?: unknown,
) =>
  handler(
    Req(`http://localhost${url}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )

beforeAll(async () => {
  routes = {
    drafts: await import('../src/server/handlers/templates/drafts/route'),
    releases: await import('../src/server/handlers/templates/releases/route'),
    installs: await import('../src/server/handlers/templates/installs/route'),
    apply: await import('../src/server/handlers/templates/installs/apply/route'),
    updates: await import('../src/server/handlers/templates/installs/updates/route'),
  }
})

describe('/api/templates drafts and releases', () => {
  it('saves, lists, gets and soft deletes a draft', async () => {
    const saved = await call(routes.drafts.POST, 'POST', '/api/templates/drafts', { doc: doc('a') })
    expect(saved.status).toBe(201)
    expect((await saved.json()).draft.title).toBe('Template one')
    const list = (await (await call(routes.drafts.GET, 'GET', '/api/templates/drafts')).json())
      .drafts as { id: string }[]
    expect(list.map((d) => d.id)).toEqual(['t1'])
    const one = await call(routes.drafts.GET, 'GET', '/api/templates/drafts?id=t1')
    expect(one.status).toBe(200)
    expect((await call(routes.drafts.GET, 'GET', '/api/templates/drafts?id=nope')).status).toBe(404)
    expect((await call(routes.drafts.DELETE, 'DELETE', '/api/templates/drafts?id=t1')).status).toBe(
      200,
    )
    expect((await call(routes.drafts.DELETE, 'DELETE', '/api/templates/drafts?id=t1')).status).toBe(
      404,
    )
    expect(
      (await (await call(routes.drafts.GET, 'GET', '/api/templates/drafts')).json()).drafts,
    ).toEqual([])
  })

  it('refuses an invalid document with 400', async () => {
    const res = await call(routes.drafts.POST, 'POST', '/api/templates/drafts', {
      doc: { schema: 1 },
    })
    expect(res.status).toBe(400)
  })

  it('adds immutable releases and refuses a repeated version with 409', async () => {
    const first = await call(routes.releases.POST, 'POST', '/api/templates/releases', {
      doc: doc('a'),
      version: '1.0.0',
    })
    expect(first.status).toBe(201)
    expect((await first.json()).release.version).toBe('1.0.0')
    const again = await call(routes.releases.POST, 'POST', '/api/templates/releases', {
      doc: doc('b'),
      version: '1.0.0',
    })
    expect(again.status).toBe(409)
    const bad = await call(routes.releases.POST, 'POST', '/api/templates/releases', {
      doc: doc('b'),
      version: '1.0',
    })
    expect(bad.status).toBe(400)
    const list = (
      await (await call(routes.releases.GET, 'GET', '/api/templates/releases?templateId=t1')).json()
    ).releases as { version: string; hash: string }[]
    expect(list.map((r) => r.version)).toEqual(['1.0.0'])
    expect(list[0]?.hash).toMatch(/^[0-9a-f]{64}$/)
  })
})

describe('/api/templates installs and updates', () => {
  const install = (version: string, text: string) => ({
    templateId: 't1',
    version,
    base: doc(text),
    doc: doc(text),
    nodeState: {},
    varValues: {},
    fromRemoved: {},
    backups: [],
    movedByUpdate: [],
  })

  it('saves, lists and removes an installed copy', async () => {
    const saved = await call(routes.installs.POST, 'POST', '/api/templates/installs', {
      id: 'i1',
      install: install('1.0.0', 'a'),
    })
    expect(saved.status).toBe(201)
    const list = (await (await call(routes.installs.GET, 'GET', '/api/templates/installs')).json())
      .installs as { id: string; install: { version: string } }[]
    expect(list.map((i) => [i.id, i.install.version])).toEqual([['i1', '1.0.0']])
    expect(
      (await call(routes.installs.DELETE, 'DELETE', '/api/templates/installs?id=nope')).status,
    ).toBe(404)
  })

  it('applies a release update once and records it', async () => {
    await call(routes.releases.POST, 'POST', '/api/templates/releases', {
      doc: doc('b'),
      version: '1.0.1',
    })
    const applied = await call(routes.apply.POST, 'POST', '/api/templates/installs/apply', {
      installId: 'i1',
      version: '1.0.1',
    })
    expect(applied.status).toBe(200)
    const result = await applied.json()
    expect(result.applied).toBe(true)
    expect(result.install.version).toBe('1.0.1')
    const repeat = await (
      await call(routes.apply.POST, 'POST', '/api/templates/installs/apply', {
        installId: 'i1',
        version: '1.0.1',
      })
    ).json()
    expect(repeat.applied).toBe(false)
    const updates = (
      await (
        await call(routes.updates.GET, 'GET', '/api/templates/installs/updates?installId=i1')
      ).json()
    ).updates as { from: string; to: string }[]
    expect(updates.map((u) => [u.from, u.to])).toEqual([['1.0.0', '1.0.1']])
    const installs = (
      await (await call(routes.installs.GET, 'GET', '/api/templates/installs')).json()
    ).installs as {
      install: { version: string; doc: { nodes: Record<string, { props?: { text?: string } }> } }
    }[]
    expect(installs[0]?.install.version).toBe('1.0.1')
    expect(installs[0]?.install.doc.nodes[A]?.props?.text).toBe('b')
  })

  it('answers 404 for an unknown install or release and 400 for a bad body', async () => {
    expect(
      (
        await call(routes.apply.POST, 'POST', '/api/templates/installs/apply', {
          installId: 'nope',
          version: '1.0.1',
        })
      ).status,
    ).toBe(404)
    expect(
      (
        await call(routes.apply.POST, 'POST', '/api/templates/installs/apply', {
          installId: 'i1',
          version: '9.9.9',
        })
      ).status,
    ).toBe(404)
    expect(
      (await call(routes.apply.POST, 'POST', '/api/templates/installs/apply', { installId: 7 }))
        .status,
    ).toBe(400)
    expect((await call(routes.updates.GET, 'GET', '/api/templates/installs/updates')).status).toBe(
      400,
    )
  })
})
