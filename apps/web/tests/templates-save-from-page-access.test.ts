/**
 * Saving a template from a page is a read of that page.
 *
 * `/api/templates` judges the workspace through `pageScope` and then read the page named in the
 * body with `getStoredPage`, which never consulted `pageAccessFor`. A seat the page itself refuses
 * could copy the page's body into a template and read it back out of the template list, and a page
 * id that does not exist answered with a 500 instead of the page route's own 404.
 */
import { LEGACY_EN as legacyEn } from '@learning-hub/core/i18n/catalogs/legacy-en'
import { en as transportPanelEn } from '@learning-hub/core/i18n/catalogs/lanes/transport-panel'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, createVerifiedSession, setPageGrant } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'tpl-page-access-')), 'db.sqlite')

const VIEWER = 'actor-tpl-viewer'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  templates: typeof import('@/server/handlers/templates/route')
}

const req = (path: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

function memberHeaders(actorId: string): Record<string, string> {
  const session = createVerifiedSession({ actorId, kind: 'browser', deviceLabel: 'test' })
  return { cookie: `lh_session=${encodeURIComponent(session.token)}` }
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    templates: await import('@/server/handlers/templates/route'),
  }
})

async function workspaceWithPages() {
  const { workspace } = await (
    await H.workspaces.POST(
      req('workspaces', 'POST', { action: 'create', name: legacyEn['notes.templates.title'] }),
    )
  ).json()
  const workspaceId = workspace.id as string
  const mk = async (title: string, markdown: string) =>
    (
      await (
        await H.pages.POST(req(`pages?workspaceId=${workspaceId}`, 'POST', { title, markdown }))
      ).json()
    ).page.id as string
  const open = await mk('Open page', 'readable words')
  const hidden = await mk('Hidden page', 'secret words')
  addPageWorkspaceMember({ workspaceId, principalId: VIEWER, role: 'viewer' })
  setPageGrant({ pageId: hidden, principalId: VIEWER, level: 'view', effect: 'deny' })
  return { workspaceId, open, hidden }
}

const saveFrom = (workspaceId: string, pageId: string, headers: Record<string, string>) =>
  H.templates.POST(
    req(
      `templates?workspaceId=${workspaceId}`,
      'POST',
      { action: 'save-from-page', pageId, title: transportPanelEn['transport.copied'] },
      headers,
    ),
  )

it('refuses a template copied from a page the caller cannot open', async () => {
  const { workspaceId, hidden } = await workspaceWithPages()
  const res = await saveFrom(workspaceId, hidden, memberHeaders(VIEWER))
  expect(res.status).toBe(404)

  const list = await (
    await H.templates.GET(
      req(`templates?workspaceId=${workspaceId}`, 'GET', undefined, memberHeaders(VIEWER)),
    )
  ).json()
  const stored = (list.templates as { title: string }[]).filter(
    (t) => t.title === transportPanelEn['transport.copied'],
  )
  expect(stored).toHaveLength(0)
})

it('still saves from a page the caller can open', async () => {
  const { workspaceId, open } = await workspaceWithPages()
  const res = await saveFrom(workspaceId, open, memberHeaders(VIEWER))
  expect(res.status).toBe(201)
  const { template } = await res.json()
  expect(template.body).toContain('readable words')
})
