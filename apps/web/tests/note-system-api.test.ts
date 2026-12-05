import { ownerHeaders } from './helpers/principal'
import { getDb, workspacePages } from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'notesys-')), 'db.sqlite')

/**
 * The note system routes end to end over the real handlers and a throwaway database: tags and
 * nested tags, search, typed properties, templates and periodic notes. Each route also refuses a
 * request that has no workspace scope.
 */
let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  tags: typeof import('@/server/handlers/note-tags/route')
  search: typeof import('@/server/handlers/note-search/route')
  props: typeof import('@/server/handlers/note-properties/route')
  pageProps: typeof import('@/server/handlers/note-properties/[id]/route')
  templates: typeof import('@/server/handlers/note-templates/route')
  render: typeof import('@/server/handlers/note-templates/[id]/route')
  periodic: typeof import('@/server/handlers/periodic-notes/route')
  periodicTemplate: typeof import('@/server/handlers/periodic-notes/template/route')
}
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
let scope = ''
async function newPage(title: string, markdown: string): Promise<string> {
  const r = await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))
  expect(r.status).toBe(201)
  return (await r.json()).page.id
}

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    tags: await import('@/server/handlers/note-tags/route'),
    search: await import('@/server/handlers/note-search/route'),
    props: await import('@/server/handlers/note-properties/route'),
    pageProps: await import('@/server/handlers/note-properties/[id]/route'),
    templates: await import('@/server/handlers/note-templates/route'),
    render: await import('@/server/handlers/note-templates/[id]/route'),
    periodic: await import('@/server/handlers/periodic-notes/route'),
    periodicTemplate: await import('@/server/handlers/periodic-notes/template/route'),
  }
  const w = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Notes' }))
  ).json()
  scope = `workspaceId=${w.workspace.id}`
})

describe('scope', () => {
  it('refuses every route without a workspace id', async () => {
    expect((await H.tags.GET(req('note-tags'))).status).toBe(400)
    expect((await H.search.GET(req('note-search?q=a'))).status).toBe(400)
    expect((await H.props.GET(req('note-properties'))).status).toBe(400)
    expect((await H.templates.GET(req('note-templates'))).status).toBe(400)
    expect((await H.periodic.GET(req('periodic-notes?kind=weekly'))).status).toBe(400)
  })
})

describe('tags', () => {
  it('builds a nested tree and lists pages by tag, with or without nested tags', async () => {
    const a = await newPage('Alpha', 'Plan #project/alpha today')
    await newPage('Beta', 'Plan #project/beta and #home')
    await newPage('Plain', 'No tags here')
    const tree = (await (await H.tags.GET(req(`note-tags?${scope}`))).json()).tree
    const project = tree.find((n: { key: string }) => n.key === 'project')
    expect(project.total).toBe(2)
    expect(project.own).toBe(0)
    expect(project.children.map((c: { key: string }) => c.key).sort()).toEqual([
      'project/alpha',
      'project/beta',
    ])
    const nested = await (await H.tags.GET(req(`note-tags?${scope}&tag=project`))).json()
    expect(nested.pages).toHaveLength(2)
    const exact = await (await H.tags.GET(req(`note-tags?${scope}&tag=project&nested=0`))).json()
    expect(exact.pages).toHaveLength(0)
    const alpha = await (await H.tags.GET(req(`note-tags?${scope}&tag=project/alpha`))).json()
    expect(alpha.pages.map((p: { id: string }) => p.id)).toEqual([a])
  })
  it('renames a tag across notes and refuses a bad name', async () => {
    const id = await newPage('Renamed', 'Notes on #old/leaf and #old')
    const r = await H.tags.PATCH(req(`note-tags?${scope}`, 'PATCH', { from: 'old', to: 'fresh' }))
    expect(r.status).toBe(200)
    expect((await r.json()).pages).toBe(1)
    const moved = await (await H.tags.GET(req(`note-tags?${scope}&tag=fresh`))).json()
    expect(moved.pages.map((p: { id: string }) => p.id)).toEqual([id])
    const gone = await (await H.tags.GET(req(`note-tags?${scope}&tag=old`))).json()
    expect(gone.pages).toHaveLength(0)
    expect(
      (await H.tags.PATCH(req(`note-tags?${scope}`, 'PATCH', { from: 'fresh', to: '123' }))).status,
    ).toBe(400)
    expect((await H.tags.PATCH(req(`note-tags?${scope}`, 'PATCH', { from: 'fresh' }))).status).toBe(
      400,
    )
  })
  it('rebuilds the index on request', async () => {
    const r = await H.tags.POST(req(`note-tags?${scope}`, 'POST', { action: 'rebuild' }))
    expect(r.status).toBe(200)
    expect((await r.json()).indexed).toBeGreaterThanOrEqual(3)
    expect((await H.tags.POST(req(`note-tags?${scope}`, 'POST', { action: 'x' }))).status).toBe(400)
  })
})

describe('typed properties and property search', () => {
  it('sets typed values, refuses a bad value, renames, removes and searches', async () => {
    const id = await newPage('Task note', 'Write the report')
    const set = (name: string, value: unknown, type?: string) =>
      H.pageProps.PUT(req(`note-properties/${id}?${scope}`, 'PUT', { name, value, type }), ctx(id))
    expect((await set('rating', '4', 'number')).status).toBe(200)
    expect((await set('status', 'open')).status).toBe(200)
    expect((await set('done', true, 'checkbox')).status).toBe(200)
    // A value that is not a number is refused and the note keeps its old value.
    expect((await set('rating', 'many', 'number')).status).toBe(400)
    const rows = (
      await (await H.pageProps.GET(req(`note-properties/${id}?${scope}`), ctx(id))).json()
    ).rows
    const rating = rows.find((r: { name: string }) => r.name === 'rating')
    expect(rating.type).toBe('number')
    expect(rating.value).toBe(4)

    const found = await (
      await H.search.GET(req(`note-search?${scope}&q=${encodeURIComponent('[rating>3]')}`))
    ).json()
    expect(found.hits.map((h: { id: string }) => h.id)).toContain(id)
    const none = await (
      await H.search.GET(req(`note-search?${scope}&q=${encodeURIComponent('[rating>9]')}`))
    ).json()
    expect(none.hits.map((h: { id: string }) => h.id)).not.toContain(id)

    const renamed = await H.pageProps.PATCH(
      req(`note-properties/${id}?${scope}`, 'PATCH', { from: 'status', to: 'state' }),
      ctx(id),
    )
    expect(renamed.status).toBe(200)
    expect((await renamed.json()).rows.map((r: { name: string }) => r.name)).toContain('state')
    const removed = await H.pageProps.DELETE(
      req(`note-properties/${id}?${scope}&name=state`, 'DELETE'),
      ctx(id),
    )
    expect((await removed.json()).rows.map((r: { name: string }) => r.name)).not.toContain('state')
  })
  it('declares a type for a name and reports usage', async () => {
    const put = await H.props.PUT(
      req(`note-properties?${scope}`, 'PUT', { name: 'mood', type: 'text' }),
    )
    expect(put.status).toBe(200)
    const overview = await (await H.props.GET(req(`note-properties?${scope}`))).json()
    expect(overview.defs.map((d: { name: string }) => d.name)).toContain('mood')
    expect(overview.usage.map((u: { name: string }) => u.name)).toContain('rating')
    expect(
      (await H.props.PUT(req(`note-properties?${scope}`, 'PUT', { name: 'x', type: 'bogus' })))
        .status,
    ).toBe(400)
    expect((await H.props.DELETE(req(`note-properties?${scope}&name=mood`, 'DELETE'))).status).toBe(
      200,
    )
  })
})

describe('search', () => {
  it('finds words, tags and negations in one query line', async () => {
    await newPage('Recipe', 'Pancakes with #food/breakfast')
    await newPage('Recipe draft', 'Pancakes draft #food/breakfast')
    const q = async (text: string) =>
      (await (await H.search.GET(req(`note-search?${scope}&q=${encodeURIComponent(text)}`))).json())
        .hits as { title: string }[]
    expect((await q('pancakes #food')).length).toBe(2)
    expect((await q('pancakes #food -draft')).map((h) => h.title)).toEqual(['Recipe'])
  })

  it('answers the row flags and counts what it left out', async () => {
    const id = await newPage('Copy rules', 'Sourdough starter notes')
    const read = async () =>
      (await (
        await H.search.GET(req(`note-search?${scope}&q=${encodeURIComponent('sourdough')}`))
      ).json()) as {
        hits: { id: string; canCopy: boolean; canShare: boolean }[]
        leftOutCount: number
      }

    const before = await read()
    const row = before.hits.find((h) => h.id === id)
    expect(row?.canCopy).toBe(true)
    expect(row?.canShare).toBe(true)
    expect(before.leftOutCount).toBe(0)

    // An owner turning copying off takes the copy action away, and the route is where that is
    // answered: the panel is never the place a permission is guessed.
    getDb().update(workspacePages).set({ noCopy: true }).where(eq(workspacePages.id, id)).run()
    expect((await read()).hits.find((h) => h.id === id)?.canCopy).toBe(false)
    getDb().update(workspacePages).set({ noCopy: false }).where(eq(workspacePages.id, id)).run()
  })
})

describe('templates', () => {
  it('saves a template, lists it, and fills it for a local date', async () => {
    const saved = await H.templates.POST(
      req(`note-templates?${scope}`, 'POST', {
        title: 'Meeting',
        markdown: '# {{title}}\nDate {{date}} ({{weekday}})\n{{cursor}}',
      }),
    )
    expect(saved.status).toBe(201)
    const { pageId } = await saved.json()
    const list = await (await H.templates.GET(req(`note-templates?${scope}&q=meet`))).json()
    expect(list.templates.map((t: { id: string }) => t.id)).toEqual([pageId])
    const filled = await H.render.POST(
      req(`note-templates/${pageId}?${scope}`, 'POST', {
        date: '2026-03-04',
        localTime: '09:30',
        locale: 'en',
        title: 'Sync',
      }),
      ctx(pageId),
    )
    expect(filled.status).toBe(200)
    const body = await filled.json()
    expect(body.text).toContain('# Sync')
    expect(body.text).toContain('2026-03-04')
    expect(typeof body.cursor).toBe('number')
    expect(
      (
        await H.render.POST(
          req(`note-templates/${pageId}?${scope}`, 'POST', {
            date: '2026-03-04',
            title: 'x',
            extra: 1,
          }),
          ctx(pageId),
        )
      ).status,
    ).toBe(400)
  })
})

describe('periodic notes', () => {
  it('opens each kind once, restores nothing twice, and steps between periods', async () => {
    const open = (b: unknown) => H.periodic.POST(req(`periodic-notes?${scope}`, 'POST', b))
    const first = await open({ kind: 'monthly', date: '2026-03-15' })
    expect(first.status).toBe(201)
    const a = await first.json()
    expect(a.key).toBe('2026-03')
    const again = await open({ kind: 'monthly', key: '2026-03' })
    expect(again.status).toBe(200)
    expect((await again.json()).page.id).toBe(a.page.id)
    expect((await (await open({ kind: 'quarterly', date: '2026-03-15' })).json()).key).toBe(
      '2026-Q1',
    )
    expect((await (await open({ kind: 'yearly', date: '2026-03-15' })).json()).key).toBe('2026')
    expect((await open({ kind: 'weekly', date: '2026-03-15' })).status).toBe(201)
    expect((await open({ kind: 'monthly', key: '2026-13' })).status).toBeGreaterThanOrEqual(400)
    expect((await open({ kind: 'monthly' })).status).toBe(400)

    const listed = await (
      await H.periodic.GET(req(`periodic-notes?${scope}&kind=monthly&date=2026-03-15`))
    ).json()
    expect(listed.pages).toHaveLength(1)
    expect(listed.period).toEqual({ key: '2026-03', previous: '2026-02', next: '2026-04' })
  })
  it('stores a template per kind and the week start', async () => {
    const put = await H.periodicTemplate.PUT(
      req(`periodic-notes/template?${scope}`, 'PUT', {
        kind: 'yearly',
        markdown: '# Year {{year}}',
      }),
    )
    expect(put.status).toBe(200)
    const got = await (
      await H.periodicTemplate.GET(req(`periodic-notes/template?${scope}&kind=yearly`))
    ).json()
    expect(got.template.markdown).toContain('Year')
    expect(
      (await H.periodic.PUT(req(`periodic-notes?${scope}`, 'PUT', { weekStart: 'sunday' }))).status,
    ).toBe(200)
    expect(
      (await (await H.periodic.GET(req(`periodic-notes?${scope}&kind=weekly`))).json()).weekStart,
    ).toBe('sunday')
    expect(
      (await H.periodic.PUT(req(`periodic-notes?${scope}`, 'PUT', { weekStart: 'friday' }))).status,
    ).toBe(400)
  })
})
