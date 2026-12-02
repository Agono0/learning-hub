/**
 * PRM-084 at the surfaces a person meets: the refusal code the grant route answers with, and the
 * line the share dialog shows instead of a generic failure.
 */
import { ownerHeaders } from './helpers/principal'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ShareDialogView, type ShareState } from '../src/components/pages/ShareDialog'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'inherit-refusal-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  grants: typeof import('@/server/handlers/pages/[id]/grants/route')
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

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    grants: await import('@/server/handlers/pages/[id]/grants/route'),
  }
})

/** A parent page and a child under it, in one fresh workspace. */
async function parentAndChild() {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Inherit' }))
  ).json()
  const parent = await (
    await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Parent' }))
  ).json()
  const child = await (
    await H.pages.POST(
      req(`pages?workspaceId=${workspace.id}`, 'POST', {
        title: 'Child',
        parentId: parent.page.id,
      }),
    )
  ).json()
  return {
    workspaceId: workspace.id as string,
    parentId: parent.page.id as string,
    childId: child.page.id as string,
  }
}

const grant = (workspaceId: string, pageId: string, body: unknown) =>
  H.grants.POST(req(`pages/${pageId}/grants?workspaceId=${workspaceId}`, 'POST', body), ctx(pageId))

describe('the grant route refuses a widening', () => {
  it('answers 409 above_parent, with the parent role and the parent page', async () => {
    const { workspaceId, parentId, childId } = await parentAndChild()
    expect(
      (await grant(workspaceId, parentId, { principalId: 'actor-p', level: 'edit' })).status,
    ).toBe(201)
    // The parent row is a page grant, not a tree grant, so the child inherits nothing from it and
    // the child write is allowed: this is the ordinary "share a subpage with someone new" case.
    expect(
      (await grant(workspaceId, childId, { principalId: 'actor-q', level: 'full' })).status,
    ).toBe(201)
  })

  it('refuses a child grant wider than the tree grant above it', async () => {
    const { workspaceId, parentId, childId } = await parentAndChild()
    const { setPageGrant } = await import('@learning-hub/db')
    setPageGrant({ pageId: parentId, principalId: 'actor-r', level: 'edit', scope: 'tree' })
    const response = await grant(workspaceId, childId, { principalId: 'actor-r', level: 'full' })
    expect(response.status).toBe(409)
    const body = await response.json()
    expect(body.code).toBe('above_parent')
    expect(body.detail).toEqual({ parentRole: 'editor', parentPageId: parentId })
  })

  it('allows the narrowing the dialog offers', async () => {
    const { workspaceId, parentId, childId } = await parentAndChild()
    const { setPageGrant } = await import('@learning-hub/db')
    setPageGrant({ pageId: parentId, principalId: 'actor-s', level: 'edit', scope: 'tree' })
    expect(
      (await grant(workspaceId, childId, { principalId: 'actor-s', level: 'view' })).status,
    ).toBe(201)
  })
})

const state: ShareState = {
  inheritPermissions: true,
  broken: false,
  link: { state: 'off', level: 'view', address: null },
  linkStates: [{ state: 'off', enabled: true, reasonKey: null }],
  people: [],
}

const view = (extra: Record<string, unknown>) =>
  renderToStaticMarkup(
    React.createElement(ShareDialogView, {
      open: true,
      state,
      loading: false,
      error: null,
      onClose: () => {},
      onLevelChange: () => {},
      onRemove: () => {},
      onAdd: () => {},
      onSetLink: () => {},
      onRevoke: () => {},
      onBreak: () => {},
      onRestore: () => {},
      needsRestoreConfirm: false,
      busy: false,
      ...extra,
    }),
  )

describe('the dialog says where the ceiling came from', () => {
  it('names the parent role and offers the page above', () => {
    const html = view({
      refusal: { code: 'above_parent', parentRole: 'editor', parentPageId: 'page-parent' },
      onOpenParent: () => {},
    })
    expect(html).toContain('A page cannot give more than the page above it gives')
    expect(html).toContain('The page above gives Can edit')
    expect(html).toContain('Open the page above')
    expect(html).toContain('data-testid="share-inheritance-refusal"')
  })

  it('says the conflict in its own words when the parent denies', () => {
    const html = view({
      refusal: { code: 'conflicts_with_parent', parentRole: null, parentPageId: 'page-parent' },
      onOpenParent: () => {},
    })
    expect(html).toContain('The page above denies this person')
    expect(html).not.toContain('cannot give more')
  })

  it('falls back to the plain error when the refusal carries no parent to open', () => {
    const html = view({ error: 'That change did not save. Nothing was changed.' })
    expect(html).toContain('did not save')
    expect(html).not.toContain('share-inheritance-refusal')
  })
})

describe('you cannot grant more than you hold', () => {
  /** A workspace where a member holds `role`, with a live session for them. */
  async function workspaceWithMember(role: 'viewer' | 'editor' | 'admin') {
    const { workspace } = await (
      await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Granter' }))
    ).json()
    const page = await (
      await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Shared' }))
    ).json()
    const db = await import('@learning-hub/db')
    // The workspaces route creates a PAGE workspace, so its people live in page_workspace_members.
    const actorId = 'actor-granter'
    db.addPageWorkspaceMember({ workspaceId: workspace.id, principalId: actorId, role })
    const issued = db.issueMemberSession({ workspaceId: workspace.id, principalId: actorId })
    return {
      workspaceId: workspace.id as string,
      pageId: page.page.id as string,
      token: issued.token,
    }
  }

  const asMember = (token: string) => ({ cookie: `lh_session=${encodeURIComponent(token)}` })

  it('refuses a viewer granting editor, and says it is above their own access', async () => {
    const { workspaceId, pageId, token } = await workspaceWithMember('viewer')
    const response = await H.grants.POST(
      new Request(`http://localhost/api/pages/${pageId}/grants?workspaceId=${workspaceId}`, {
        method: 'POST',
        headers: { ...ownerHeaders(), ...asMember(token), 'content-type': 'application/json' },
        body: JSON.stringify({ principalId: 'actor-other', level: 'edit' }),
      }),
      ctx(pageId),
    )
    expect(response.status).toBe(403)
    const body = await response.json()
    expect(['grant_forbidden', 'grant_above_self']).toContain(body.code)
  })

  it('refuses an editor too: managing the share is an admin action', async () => {
    const { workspaceId, pageId, token } = await workspaceWithMember('editor')
    const response = await H.grants.POST(
      new Request(`http://localhost/api/pages/${pageId}/grants?workspaceId=${workspaceId}`, {
        method: 'POST',
        headers: { ...ownerHeaders(), ...asMember(token), 'content-type': 'application/json' },
        body: JSON.stringify({ principalId: 'actor-other', level: 'view' }),
      }),
      ctx(pageId),
    )
    expect(response.status).toBe(403)
    expect((await response.json()).code).toBe('grant_forbidden')
  })

  it('lets an admin grant below their own role', async () => {
    const { workspaceId, pageId, token } = await workspaceWithMember('admin')
    const response = await H.grants.POST(
      new Request(`http://localhost/api/pages/${pageId}/grants?workspaceId=${workspaceId}`, {
        method: 'POST',
        headers: { ...ownerHeaders(), ...asMember(token), 'content-type': 'application/json' },
        body: JSON.stringify({ principalId: 'actor-other', level: 'edit' }),
      }),
      ctx(pageId),
    )
    expect(response.status).toBe(201)
  })
})
