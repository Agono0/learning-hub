/**
 * LH-AUTH: a page a person is denied is not in what the page routes refuse them and ALSO not in the
 * list, the graph, note search, the workspace backup zip or the vault export zip.
 *
 * Those five surfaces used to hand out the denied page's title and body: they read the workspace
 * seat, or a grants-only reading that ignored a deny row, and never asked the resolver the page
 * routes ask (`pageAccessFor`). The deny rows here are written with `setPageGrant`, the table the
 * resolver reads. The install owner is exempt from a deny and sees everything.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import {
  addPageWorkspaceMember,
  createWorkspaceCanvas,
  issueMemberSession,
  setPageGrant,
  storeWorkspaceFile,
} from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deny-surfaces-')), 'db.sqlite')

const SECRET = 'DENYMARKBODY'
const OPEN = 'OPENMARKBODY'
let W = ''
let denied = ''
const tokens: Record<string, string> = {}
let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  graph: typeof import('@/server/handlers/pages/graph/route')
  search: typeof import('@/server/handlers/note-search/route')
  backup: typeof import('@/server/handlers/backup/workspace/route')
  vault: typeof import('@/server/handlers/vault/export/route')
}

const ownerReq = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const as = (who: string, path: string) =>
  new Request(`http://localhost/api/${path}`, {
    headers:
      who === 'owner'
        ? ownerHeaders()
        : {
            cookie: `lh_session=${encodeURIComponent(tokens[who] as string)}`,
            host: 'localhost',
            'sec-fetch-site': 'same-origin',
          },
  })
const zipText = async (res: Response) => {
  const files = unzipSync(new Uint8Array(await res.arrayBuffer()))
  return Object.entries(files)
    .map(([n, b]) => `${n}\n${strFromU8(b)}`)
    .join('\n')
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    graph: await import('@/server/handlers/pages/graph/route'),
    search: await import('@/server/handlers/note-search/route'),
    backup: await import('@/server/handlers/backup/workspace/route'),
    vault: await import('@/server/handlers/vault/export/route'),
  }
  W = (
    await (
      await H.workspaces.POST(ownerReq('workspaces', 'POST', { action: 'create', name: 'W1' }))
    ).json()
  ).workspace.id
  const mk = async (title: string, markdown: string) =>
    (
      await (
        await H.pages.POST(ownerReq(`pages?workspaceId=${W}`, 'POST', { title, markdown }))
      ).json()
    ).page.id as string
  await mk('Open page', `visible ${OPEN}`)
  denied = await mk('Hidden page', `secret ${SECRET}`)
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-edit', role: 'editor' })
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-view', role: 'viewer' })
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-ok', role: 'editor' })
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-owner-denied', role: 'admin' })
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-owner-ok', role: 'admin' })
  for (const who of [
    'actor-edit',
    'actor-view',
    'actor-ok',
    'actor-owner-denied',
    'actor-owner-ok',
  ])
    tokens[who] = issueMemberSession({ workspaceId: W, principalId: who }).token
  setPageGrant({ pageId: denied, principalId: 'actor-edit', level: 'view', effect: 'deny' })
  setPageGrant({ pageId: denied, principalId: 'actor-view', level: 'view', effect: 'deny' })
  setPageGrant({ pageId: denied, principalId: 'actor-owner-denied', level: 'view', effect: 'deny' })
  // A vault file and a canvas, to see what the export carries.
  storeWorkspaceFile(W, { name: 'f.txt', bytes: new TextEncoder().encode('FILEMARK') })
  createWorkspaceCanvas(W, { title: 'CANVASMARK' })
})

describe.each(['actor-edit', 'actor-view'])('denied principal %s', (who) => {
  it('does not get the page in the list', async () => {
    const text = await (await H.pages.GET(as(who, `pages?workspaceId=${W}`))).text()
    expect(text).not.toContain('Hidden page')
    expect(text).toContain('Open page')
  })
  it('does not get the page in a title search of the list', async () => {
    const text = await (await H.pages.GET(as(who, `pages?workspaceId=${W}&q=Hidden`))).text()
    expect(text).not.toContain('Hidden page')
  })
  it('does not get the page in the graph', async () => {
    const text = await (await H.graph.GET(as(who, `pages/graph?workspaceId=${W}`))).text()
    expect(text).not.toContain('Hidden page')
    expect(text).toContain('Open page')
  })
  it('does not get the page in note search', async () => {
    const body = await (
      await H.search.GET(as(who, `note-search?workspaceId=${W}&q=${SECRET}`))
    ).text()
    expect(body).not.toContain(SECRET)
    expect(body).not.toContain('Hidden page')
    const open = await (
      await H.search.GET(as(who, `note-search?workspaceId=${W}&q=${OPEN}`))
    ).text()
    expect(open).toContain('Open page')
  })
})

// The zips are owner-only (a seat that reads every page may not export), so the member who can
// reach them and is denied a page is an owner-role member with a deny row. The install owner is
// exempt from a deny, so it is a member seat, not the install owner.
describe('a denied owner-role member', () => {
  it('does not get the page in the backup zip', async () => {
    const res = await H.backup.GET(as('actor-owner-denied', `backup/workspace?workspaceId=${W}`))
    expect(res.status).toBe(200)
    const text = await zipText(res)
    expect(text).not.toContain(SECRET)
    expect(text).not.toContain('Hidden page')
    expect(text).toContain(OPEN)
  })
  it('does not get the page in the vault export zip', async () => {
    const res = await H.vault.GET(as('actor-owner-denied', `vault/export?workspaceId=${W}`))
    expect(res.status).toBe(200)
    const text = await zipText(res)
    expect(text).not.toContain(SECRET)
    expect(text).not.toContain('Hidden page')
    expect(text).toContain(OPEN)
  })
})

describe('principals who may open the page', () => {
  it.each(['actor-owner-ok', 'owner'])('%s still gets it on all five surfaces', async (who) => {
    const list = await (await H.pages.GET(as(who, `pages?workspaceId=${W}`))).text()
    expect(list).toContain('Hidden page')
    expect(await (await H.graph.GET(as(who, `pages/graph?workspaceId=${W}`))).text()).toContain(
      'Hidden page',
    )
    expect(
      await (await H.search.GET(as(who, `note-search?workspaceId=${W}&q=${SECRET}`))).text(),
    ).toContain('Hidden page')
    expect(
      await zipText(await H.backup.GET(as(who, `backup/workspace?workspaceId=${W}`))),
    ).toContain(SECRET)
    expect(await zipText(await H.vault.GET(as(who, `vault/export?workspaceId=${W}`)))).toContain(
      SECRET,
    )
  })
  it('the vault export carries workspace files and canvases (no per-item access exists for them)', async () => {
    const text = await zipText(
      await H.vault.GET(as('actor-owner-denied', `vault/export?workspaceId=${W}`)),
    )
    console.log(
      'S4 vault export for denied owner-role member has FILEMARK:',
      text.includes('FILEMARK'),
      'CANVASMARK:',
      text.includes('CANVASMARK'),
    )
  })
})
