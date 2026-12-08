/**
 * /api/ideas/links and /api/ideas/projects (lane A16, IDE-106 and IDE-121): the owner session is
 * resolved first on every verb, a header or query that names an actor is never identity, and the
 * link rules (no self link, unknown idea 404, repeat POST idempotent) hold over HTTP.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { linksForIdea } from '../src/components/ideas/IdeaLinksPanel'
import { PromotedProjects } from '../src/components/ideas/PromotedProjects'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ideas-links-')), 'a.db')

let links: typeof import('../src/server/handlers/ideas/links/route')
let projects: typeof import('../src/server/handlers/ideas/projects/route')
let db: typeof import('@learning-hub/db')
let owner: TestOwner

beforeAll(async () => {
  owner = await makeTestOwner()
  links = await import('../src/server/handlers/ideas/links/route')
  projects = await import('../src/server/handlers/ideas/projects/route')
  db = await import('@learning-hub/db')
})

const ctx = { params: Promise.resolve({}) }
/** No credential at all; the actor headers are decoys and must change nothing. */
const bare = (path: string, init: RequestInit = {}) =>
  new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: {
      host: 'localhost:3000',
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
      'x-actor-id': 'local',
      ...(init.headers as Record<string, string> | undefined),
    },
  })

describe('no credential: every verb answers 401 before touching a row', () => {
  it('GET /api/ideas/links', async () => {
    const res = await links.GET(bare('/api/ideas/links?actorId=local'), ctx)
    expect(res.status).toBe(401)
  })
  it('POST /api/ideas/links does not create', async () => {
    const a = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'bare a' })
    const b = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'bare b' })
    const res = await links.POST(
      bare('/api/ideas/links', {
        method: 'POST',
        body: JSON.stringify({ fromIdeaId: a.id, toIdeaId: b.id, actorId: 'local' }),
      }),
      ctx,
    )
    expect(res.status).toBe(401)
    expect(db.listIdeaLinks({ ideaId: a.id })).toEqual([])
  })
  it('DELETE /api/ideas/links does not delete', async () => {
    const a = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'del a' })
    const b = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'del b' })
    const link = db.createIdeaLink({ fromIdeaId: a.id, toIdeaId: b.id })
    const res = await links.DELETE(
      bare(`/api/ideas/links?id=${link.id}`, { method: 'DELETE' }),
      ctx,
    )
    expect(res.status).toBe(401)
    expect(db.listIdeaLinks({ ideaId: a.id })).toHaveLength(1)
  })
  it('GET /api/ideas/projects', async () => {
    const res = await projects.GET(bare('/api/ideas/projects'), ctx)
    expect(res.status).toBe(401)
  })
})

describe('a cross-site write with the owner cookie is refused', () => {
  it('POST /api/ideas/links', async () => {
    const req = new Request('http://localhost:3000/api/ideas/links', {
      method: 'POST',
      headers: {
        cookie: owner.cookie,
        host: 'localhost:3000',
        'sec-fetch-site': 'cross-site',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ fromIdeaId: 1, toIdeaId: 2 }),
    })
    const res = await links.POST(req, ctx)
    expect(res.status).toBe(403)
  })
})

describe('owner session', () => {
  it('creates, lists, repeats idempotently and deletes a link', async () => {
    const a = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'owner a' })
    const b = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'owner b' })
    const body = { fromIdeaId: a.id, toIdeaId: b.id, type: 'supports', context: 'why' }
    const created = await links.POST(
      owner.request('/api/ideas/links', { method: 'POST', json: body }),
      ctx,
    )
    expect(created.status).toBe(200)
    const { link } = (await created.json()) as {
      link: { id: number; type: string; context: string }
    }
    expect(link).toMatchObject({ type: 'supports', context: 'why' })

    const repeat = await links.POST(
      owner.request('/api/ideas/links', { method: 'POST', json: body }),
      ctx,
    )
    expect(((await repeat.json()) as { link: { id: number } }).link.id).toBe(link.id)

    const listed = await links.GET(owner.request(`/api/ideas/links?ideaId=${a.id}`), ctx)
    expect(((await listed.json()) as { links: unknown[] }).links).toHaveLength(1)

    const del = await links.DELETE(
      owner.request(`/api/ideas/links?id=${link.id}`, { method: 'DELETE' }),
      ctx,
    )
    expect(del.status).toBe(200)
    const gone = await links.DELETE(
      owner.request(`/api/ideas/links?id=${link.id}`, { method: 'DELETE' }),
      ctx,
    )
    expect(gone.status).toBe(404)
  })

  it('answers 400 for a self link and 404 for an unknown idea', async () => {
    const a = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'self' })
    const self = await links.POST(
      owner.request('/api/ideas/links', {
        method: 'POST',
        json: { fromIdeaId: a.id, toIdeaId: a.id },
      }),
      ctx,
    )
    expect(self.status).toBe(400)
    const missing = await links.POST(
      owner.request('/api/ideas/links', {
        method: 'POST',
        json: { fromIdeaId: a.id, toIdeaId: 99999 },
      }),
      ctx,
    )
    expect(missing.status).toBe(404)
  })

  it('rejects an unknown type and an oversized context', async () => {
    const a = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'v a' })
    const b = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'v b' })
    for (const extra of [{ type: 'nonsense' }, { context: 'x'.repeat(1001) }]) {
      const res = await links.POST(
        owner.request('/api/ideas/links', {
          method: 'POST',
          json: { fromIdeaId: a.id, toIdeaId: b.id, ...extra },
        }),
        ctx,
      )
      expect(res.status).toBe(400)
    }
  })

  it('lists promoted projects with the source idea', async () => {
    const a = db.createIdea(db.INSTALL_CONTENT_SCOPE, { title: 'grows into a project' })
    db.updateIdea(a.id, { promote: true })
    const res = await projects.GET(owner.request('/api/ideas/projects'), ctx)
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      projects: { project: { title: string }; idea: { id: number } | null }[]
    }
    expect(body.projects.some((p) => p.idea?.id === a.id)).toBe(true)
  })
})

describe('link panel and projects list (EN and AR)', () => {
  const ideas = [
    { id: 1, title: 'alpha' },
    { id: 2, title: 'beta' },
  ]
  it('describes both directions with the other idea title', () => {
    const rows = linksForIdea(
      1,
      [
        { id: 10, fromIdeaId: 1, toIdeaId: 2, type: 'supports' },
        { id: 11, fromIdeaId: 2, toIdeaId: 1, type: 'refines' },
        { id: 12, fromIdeaId: 2, toIdeaId: 3, type: 'related' },
      ],
      ideas,
    )
    expect(rows.map((r) => [r.link.id, r.direction, r.otherTitle])).toEqual([
      [10, 'out', 'beta'],
      [11, 'in', 'beta'],
    ])
  })

  it('every new key resolves in English and in Arabic, and Arabic differs', () => {
    const en = createTranslator('en')
    const ar = createTranslator('ar')
    const keys = [
      'ideas.links.title',
      'ideas.links.add',
      'ideas.links.type.parent-of',
      'ideas.links.error',
      'ideas.projects.title',
      'ideas.projects.empty',
      'ideas.projects.fromDeleted',
    ]
    for (const k of keys) {
      expect(en.t(k)).not.toBe(k)
      expect(ar.t(k)).not.toBe(k)
      expect(ar.t(k)).not.toBe(en.t(k))
    }
    expect(ar.t('ideas.projects.from', { title: 'x' })).toContain('x')
  })

  it('renders the projects list, the highlight, the empty state and the error state', () => {
    const { t } = createTranslator('en')
    const items = [
      {
        project: { id: 7, title: 'P', description: null, status: 'active' },
        idea: { id: 1, title: 'alpha' },
      },
      { project: { id: 8, title: 'Q', description: null, status: 'done' }, idea: null },
    ]
    const html = renderToStaticMarkup(
      React.createElement(PromotedProjects, { items, highlightId: 7, tr: t }),
    )
    expect(html).toContain('id="project-7"')
    expect(html).toContain('aria-current="true"')
    expect(html).toContain('from &quot;alpha&quot;')
    expect(html).toContain('its idea was deleted')
    expect(
      renderToStaticMarkup(React.createElement(PromotedProjects, { items: [], tr: t })),
    ).toContain('Promote an idea')
    expect(
      renderToStaticMarkup(
        React.createElement(PromotedProjects, { items: [], isError: true, tr: t }),
      ),
    ).toContain('role="alert"')
  })
})
