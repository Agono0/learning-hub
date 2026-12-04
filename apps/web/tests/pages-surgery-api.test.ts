/**
 * Note surgery on one page (spec 05.49 and 05.50, KNW-620 to KNW-631).
 *
 * What matters here: the preview says what a merge will do before anything is written, the merge
 * appends the source under its own heading and trashes it, a split creates one page per heading and
 * leaves the index behind, an extract puts the selection in a new page and a link where it was, and a
 * passage link is built from the selection without storing anything.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'pagesurgery-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  surgery: typeof import('@/server/handlers/pages/[id]/surgery/route')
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

let workspaceId = ''
const scope = () => `workspaceId=${workspaceId}`

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    surgery: await import('@/server/handlers/pages/[id]/surgery/route'),
  }
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Surgery' }))
  ).json()
  workspaceId = workspace.id
})

const createPage = async (title: string, markdown: string) => {
  const { page } = await (
    await H.pages.POST(req(`pages?${scope()}`, 'POST', { title, markdown }))
  ).json()
  return page as { id: string }
}
// Read the stored page straight from the repo: the route's response shape is not what this test is
// about, and the markdown the surgery wrote is.
const readPage = async (id: string) => {
  const { getStoredPage } = await import('@learning-hub/db')
  return getStoredPage(id, workspaceId) as unknown as {
    page: { id: string; title: string; deletedAt: number | null }
    markdown: string
  }
}
const surgery = (id: string, method: string, query = '', body?: unknown) =>
  H.surgery[method === 'GET' ? 'GET' : 'POST'](
    req(`pages/${id}/surgery?${scope()}${query}`, method, body),
    { params: Promise.resolve({ id }) },
  )

it('previews a merge without writing, then merges and trashes the source', async () => {
  const target = await createPage('Target', '# Target\n\ntarget body\n')
  const source = await createPage('Source', '# Source\n\nsource body\n')

  const preview = await (
    await surgery(target.id, 'GET', `&action=merge-preview&sourceId=${source.id}`)
  ).json()
  expect(preview.ok).toBe(true)
  expect(preview.combinedText).toContain('## Source')
  expect(preview.combinedText).toContain('source body')
  // The preview wrote nothing.
  expect((await readPage(target.id)).markdown).not.toContain('source body')

  const merged = await (
    await surgery(target.id, 'POST', '', { action: 'merge', sourceId: source.id })
  ).json()
  expect(merged.ok).toBe(true)
  expect(merged.sourceFate).toBe('trash')
  expect((await readPage(target.id)).markdown).toContain('source body')
  expect((await readPage(source.id)).page.deletedAt).not.toBeNull()
})

it('refuses to merge a page into itself', async () => {
  const page = await createPage('Alone', '# Alone\n\nbody\n')
  const response = await surgery(page.id, 'GET', `&action=merge-preview&sourceId=${page.id}`)
  expect((await response.json()).code).toBe('same-note')
})

it('splits by heading into one page each and leaves an index behind', async () => {
  const page = await createPage('Big', 'intro\n\n## One\n\nfirst\n\n## Two\n\nsecond\n')
  const plan = await (await surgery(page.id, 'GET', '&action=split-plan&level=2')).json()
  expect(plan.ok).toBe(true)
  expect(plan.notes.map((note: { title: string }) => note.title)).toEqual(['One', 'Two'])

  const split = await (await surgery(page.id, 'POST', '', { action: 'split', level: 2 })).json()
  expect(split.ok).toBe(true)
  expect(split.created).toHaveLength(2)
  const index = (await readPage(page.id)).markdown
  expect(index).toContain('[[One]]')
  expect(index).toContain('[[Two]]')
  expect(index).toContain('intro')
})

it('refuses a split where no heading of that level exists', async () => {
  const page = await createPage('Flat', 'no headings here\n')
  const response = await surgery(page.id, 'POST', '', { action: 'split', level: 1 })
  expect(response.status).toBe(409)
  expect((await response.json()).code).toBe('no-sections')
})

it('extracts a selection into its own page and leaves a link where it was', async () => {
  const page = await createPage('Extract', 'alpha beta gamma\n')
  const start = 6
  const end = 10
  const extracted = await (
    await surgery(page.id, 'POST', '', { action: 'extract', start, end, mode: 'link' })
  ).json()
  expect(extracted.ok).toBe(true)
  expect(extracted.created.title).toBe('beta')
  expect(extracted.replacement).toBe('[[beta]]')
  const source = (await readPage(page.id)).markdown
  expect(source).toContain('[[beta]]')
  expect(source).not.toContain('beta gamma')
})

it('builds a passage link from the selection and stores nothing', async () => {
  const page = await createPage('Passage', 'the quick brown fox\n')
  const built = await (
    await surgery(page.id, 'POST', '', {
      action: 'passage',
      start: 4,
      end: 9,
      base: 'https://hub.example',
    })
  ).json()
  expect(built.ok).toBe(true)
  expect(built.wiki).toContain('[[Passage#^p-')
  expect(built.url).toContain('/notes/')
  expect(built.url).toContain('range=4-9')
  // The page is unchanged: a passage lives in the link.
  expect((await readPage(page.id)).markdown).toContain('the quick brown fox')
})
