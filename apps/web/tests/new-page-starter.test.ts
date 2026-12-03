/**
 * New page from a starter (spec 04 PGS-122 and PGS-124 rule 5): the new page flow creates a page
 * with its body already written, in one action, and still obeys the workspace's new page rules.
 *
 * Before this, `POST /api/pages` with no body produced a page called "Untitled page" with nothing in
 * it, so a learner's first minute in the product was an empty editor.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'new-page-starter-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  newSettings: typeof import('@/server/handlers/pages/new-settings/route')
  repo: typeof import('@learning-hub/db')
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

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    newSettings: await import('@/server/handlers/pages/new-settings/route'),
    repo: await import('@learning-hub/db'),
  }
})

async function workspace(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return { id: workspace.id as string, scope: `workspaceId=${workspace.id}` }
}

it('creates a page from a starter with its body written, in one request', async () => {
  const { id, scope } = await workspace('Starter')
  const res = await H.pages.POST(
    req(`pages?${scope}&locale=en`, 'POST', { starterId: 'builtin:course-hub' }),
  )
  expect(res.status).toBe(201)
  const made = await res.json()
  expect(made.page.title).toBe('Course hub')
  const stored = H.repo.getStoredPage(made.page.id, id)
  expect(stored.markdown).toContain('## Syllabus')
  expect(stored.markdown).toContain('## Review log')
  // The date column is filled with today, so the review log is usable as it lands.
  expect(stored.markdown).toMatch(/\d{4}-\d{2}-\d{2}/)
})

it('keeps a title the caller names, and still writes the starter body', async () => {
  const { id, scope } = await workspace('StarterTitle')
  const made = await (
    await H.pages.POST(
      req(`pages?${scope}`, 'POST', {
        starterId: 'builtin:cornell-note',
        title: 'BIO 201 lecture 4',
      }),
    )
  ).json()
  expect(made.page.title).toBe('BIO 201 lecture 4')
  expect(H.repo.getStoredPage(made.page.id, id).markdown).toContain('## Cues')
})

it('leaves a blank page exactly as it was when no starter is named', async () => {
  const { id, scope } = await workspace('Blank')
  const made = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Untitled page' }))
  ).json()
  expect(made.page.title).toBe('Untitled page')
  expect(H.repo.getStoredPage(made.page.id, id).markdown ?? '').toBe('')
})

it('refuses a starter id that does not exist instead of creating an empty page', async () => {
  const { scope } = await workspace('StarterMissing')
  const res = await H.pages.POST(
    req(`pages?${scope}`, 'POST', { starterId: 'builtin:no-such-starter' }),
  )
  expect(res.status).toBe(400)
  expect((await res.json()).code).toBe('unknown_starter')
})

it('still applies the workspace default parent to a page made from a starter', async () => {
  const { id, scope } = await workspace('StarterParent')
  const folder = H.repo.createStoredPage({ workspaceId: id, title: 'Course work', markdown: '' })
  await H.newSettings.PUT(req(`pages/new-settings?${scope}`, 'PUT', { defaultParentId: folder.id }))
  const made = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { starterId: 'builtin:exam-plan' }))
  ).json()
  expect(made.page.parentId).toBe(folder.id)
})
