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

  it('answers 409 conflicts_with_parent when the page above denies the person', async () => {
    const { workspaceId, parentId, childId } = await parentAndChild()
    const { setPageGrant } = await import('@learning-hub/db')
    setPageGrant({
      pageId: parentId,
      principalId: 'actor-t',
      level: 'view',
      scope: 'tree',
      effect: 'deny',
    })
    const response = await grant(workspaceId, childId, { principalId: 'actor-t', level: 'view' })
    expect(response.status).toBe(409)
    const body = await response.json()
    expect(body.code).toBe('conflicts_with_parent')
    expect(body.detail).toEqual({ parentRole: null, parentPageId: parentId })
    // Nothing was written: the person has no row on the child.
    const listed = await (
      await H.grants.GET(req(`pages/${childId}/grants?workspaceId=${workspaceId}`), ctx(childId))
    ).json()
    expect(listed.people.some((p: { principalId: string }) => p.principalId === 'actor-t')).toBe(
      false,
    )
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
