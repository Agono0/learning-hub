/**
 * VTB-435 / VTB-440: the install rules on /api/templates/installs. A brand-new copy sent with a
 * recipient choice is checked (view-only refused, one copy per template, licence validated) and the
 * level and licence are stored with it. Device copies without a recipient and updates to an
 * existing copy keep the old behaviour.
 *
 * The device database and the sign-in are replaced by an in-memory store and a no-op principal,
 * so this suite runs without the SQLite driver. The SQLite repo itself is not exercised here.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(
  () => new Map<string, { id: string; installedAt: number; updatedAt: number; install: unknown }>(),
)

// The route imports these three from `@learning-hub/db/repos/template-builder` (#4814), not from the
// package index, so the mock has to name that module. The literal is deliberate: replacing the leaf
// whole is what keeps the SQLite driver out of this suite, and the route takes nothing else from it.
vi.mock('@learning-hub/db/repos/template-builder', () => ({
  listTemplateInstalls: () => [...store.values()],
  saveTemplateInstall: (id: string, install: unknown) => {
    const record = { id, installedAt: 1, updatedAt: 1, install }
    store.set(id, record)
    return record
  },
  removeTemplateInstall: (id: string) => store.delete(id),
}))
vi.mock('@/lib/auth', () => ({ requirePrincipal: () => ({ actorId: 'owner' }) }))

const id = (c: string) => c.repeat(21)
const R = id('r')
const A = id('a')
const doc = (templateId: string) => ({
  schema: 1,
  templateId,
  title: 'Template one',
  pages: [{ id: 'p', title: 'P', root: R }],
  nodes: {
    [R]: { id: R, kind: 'stack', children: [A] },
    [A]: { id: A, kind: 'text', props: { text: 'hi' }, lock: 'input' },
  },
  breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
})

// Shape of an installed copy as the studio sends it (see installFromRelease in core).
const install = (templateId: string) => ({
  templateId,
  version: '1.0.0',
  base: doc(templateId),
  doc: doc(templateId),
  nodeState: {},
  varValues: {},
  fromRemoved: {},
  backups: [],
  movedByUpdate: [],
})

let installs: typeof import('../src/server/handlers/templates/installs/route')

const call = (method: 'GET' | 'POST' | 'DELETE', url: string, body?: unknown) =>
  installs[method](
    new Request(`http://localhost${url}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )

beforeAll(async () => {
  installs = await import('../src/server/handlers/templates/installs/route')
})

describe('/api/templates/installs install rules (VTB-435, VTB-440)', () => {
  it('refuses a view-only recipient and saves nothing', async () => {
    const res = await call('POST', '/api/templates/installs', {
      id: 'copy-view',
      install: install('t-view'),
      recipient: { level: 'view', licence: null },
    })
    expect(res.status).toBe(403)
    const body = await res.json()
    expect(body.code).toBe('view-only')
    const list = await (await call('GET', '/api/templates/installs')).json()
    expect(list.installs.map((r: { id: string }) => r.id)).not.toContain('copy-view')
  })

  it('refuses a malformed recipient choice with 400', async () => {
    const res = await call('POST', '/api/templates/installs', {
      id: 'copy-bad',
      install: install('t-bad'),
      recipient: { level: 'owner', licence: null },
    })
    expect(res.status).toBe(400)
    expect((await res.json()).code).toBe('bad-level')
  })

  it('refuses a licence with no text when the kind is custom', async () => {
    const res = await call('POST', '/api/templates/installs', {
      id: 'copy-custom',
      install: install('t-custom'),
      recipient: { level: 'install', licence: { kind: 'custom', text: '' } },
    })
    expect(res.status).toBe(400)
    expect((await res.json()).code).toBe('licence-invalid')
  })

  it('installs with the level and licence stored with the copy', async () => {
    const res = await call('POST', '/api/templates/installs', {
      id: 'copy-one',
      install: install('t-one'),
      recipient: { level: 'install', licence: { kind: 'share-with-credit', text: 'Credit me' } },
    })
    expect(res.status).toBe(201)
    const list = await (await call('GET', '/api/templates/installs')).json()
    const saved = list.installs.find((r: { id: string }) => r.id === 'copy-one')
    expect(saved.install.recipient).toEqual({
      level: 'install',
      licence: { kind: 'share-with-credit', text: 'Credit me' },
    })
  })

  it('refuses a second copy of the same template and names the copy already there', async () => {
    const res = await call('POST', '/api/templates/installs', {
      id: 'copy-two',
      install: install('t-one'),
      recipient: { level: 'install', licence: null },
    })
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.code).toBe('duplicate')
    expect(body.detail).toEqual({ existingId: 'copy-one' })
  })

  it('updates an existing copy with a recipient without the duplicate check', async () => {
    const res = await call('POST', '/api/templates/installs', {
      id: 'copy-one',
      install: install('t-one'),
      recipient: { level: 'install', licence: null },
    })
    expect(res.status).toBe(200)
  })

  it('refuses a copy id that already belongs to another template, and leaves that copy alone', async () => {
    const before = await (await call('GET', '/api/templates/installs')).json()
    expect(before.installs.find((r: { id: string }) => r.id === 'copy-one').install.templateId).toBe(
      't-one',
    )
    const res = await call('POST', '/api/templates/installs', {
      id: 'copy-one',
      install: install('t-other'),
    })
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.code).toBe('id-taken')
    expect(body.detail).toEqual({ existingTemplateId: 't-one' })
    const after = await (await call('GET', '/api/templates/installs')).json()
    expect(after.installs.find((r: { id: string }) => r.id === 'copy-one').install.templateId).toBe(
      't-one',
    )
  })

  it('saves a device copy sent without a recipient as before', async () => {
    const res = await call('POST', '/api/templates/installs', {
      id: 'copy-device',
      install: install('t-one'),
    })
    expect(res.status).toBe(201)
  })
})
