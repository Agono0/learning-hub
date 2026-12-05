/**
 * LH-AUTH: the audit log, the workspace backup zip and the vault export zip are owner-only, in the
 * handler. A member who can read every page (an editor, a viewer) used to pull every page body in
 * one zip, and the whole workspace log, because these routes checked the seat and nothing more.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-owner-exports-')), 'db.sqlite')

const MARK = 'EXPORTMARKBODY'
let W = ''
const tokens: Record<string, string> = {}
let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  audit: typeof import('@/server/handlers/audit/route')
  backup: typeof import('@/server/handlers/backup/workspace/route')
  vault: typeof import('@/server/handlers/vault/export/route')
}
const req = (who: string, path: string) =>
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
const zipText = async (res: Response) =>
  Object.entries(unzipSync(new Uint8Array(await res.arrayBuffer())))
    .map(([n, b]) => `${n}\n${strFromU8(b)}`)
    .join('\n')

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    audit: await import('@/server/handlers/audit/route'),
    backup: await import('@/server/handlers/backup/workspace/route'),
    vault: await import('@/server/handlers/vault/export/route'),
  }
  W = (
    await (
      await H.workspaces.POST(
        new Request('http://localhost/api/workspaces', {
          method: 'POST',
          headers: { ...ownerHeaders(), 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'create', name: 'W1' }),
        }),
      )
    ).json()
  ).workspace.id
  await H.pages.POST(
    new Request(`http://localhost/api/pages?workspaceId=${W}`, {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Plan', markdown: `body ${MARK}` }),
    }),
  )
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-edit', role: 'editor' })
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-view', role: 'viewer' })
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-owner', role: 'admin' })
  for (const who of ['actor-edit', 'actor-view', 'actor-owner'])
    tokens[who] = issueMemberSession({ workspaceId: W, principalId: who }).token
})

describe('non-owner seats are refused in the handler', () => {
  it.each(['actor-edit', 'actor-view'])('%s gets 403 on all three and no body', async (who) => {
    const surfaces = [
      H.vault.GET(req(who, `vault/export?workspaceId=${W}`)),
      H.backup.GET(req(who, `backup/workspace?workspaceId=${W}`)),
      H.audit.GET(req(who, `audit?workspaceId=${W}`)),
    ]
    for (const res of await Promise.all(surfaces)) {
      expect(res.status).toBe(403)
      expect(await res.text()).not.toContain(MARK)
    }
  })
  it('an editor can read every page yet still cannot export the workspace', async () => {
    const page = await (await H.pages.GET(req('actor-edit', `pages?workspaceId=${W}`))).text()
    expect(page).toContain('Plan')
    expect((await H.vault.GET(req('actor-edit', `vault/export?workspaceId=${W}`))).status).toBe(403)
  })
})

describe('the owner path is unchanged', () => {
  it.each(['owner', 'actor-owner'])('%s still gets the zips and the log', async (who) => {
    const v = await H.vault.GET(req(who, `vault/export?workspaceId=${W}`))
    expect(v.status).toBe(200)
    expect(await zipText(v)).toContain(MARK)
    const b = await H.backup.GET(req(who, `backup/workspace?workspaceId=${W}`))
    expect(b.status).toBe(200)
    expect(await zipText(b)).toContain(MARK)
    const a = await H.audit.GET(req(who, `audit?workspaceId=${W}`))
    expect(a.status).toBe(200)
    expect(await a.json()).toHaveProperty('entries')
  })
})
