/**
 * Replace proposals (spec 09 COL-037): a proposal can strike a range and put new text in its place,
 * the page header count sees it as pending, and accepting applies the replacement once. The
 * suggestions route itself predates the requirePrincipal rule (PGS-314), so these cases cover what
 * this change adds: the replacement text is required, and accepting applies it exactly once.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'sug-replace-')), 'db.sqlite')

let H: {
  suggestions: typeof import('@/server/handlers/pages/[id]/suggestions/route')
  accept: typeof import('@/server/handlers/pages/[id]/suggestions/[suggestionId]/accept/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
}

const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string, suggestionId = 'x') => ({ params: Promise.resolve({ id, suggestionId }) })

beforeAll(async () => {
  H = {
    suggestions: await import('@/server/handlers/pages/[id]/suggestions/route'),
    accept: await import('@/server/handlers/pages/[id]/suggestions/[suggestionId]/accept/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
  }
})

async function setup(name = 'Suggesting', markdown = 'The plan is long.') {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Plan', markdown }))
  ).json()
  return { scope, page }
}

const propose = (scope: string, pageId: string, body: Record<string, unknown>) =>
  H.suggestions.POST(req(`pages/${pageId}/suggestions?${scope}`, 'POST', body), ctx(pageId))

describe('replace proposals', () => {
  it('needs the replacement text on a replace', async () => {
    const { scope, page } = await setup('Suggesting validate')
    const res = await propose(scope, page.id, {
      blockId: 'b1',
      kind: 'replace',
      startOffset: 12,
      endOffset: 16,
      text: 'long',
    })
    expect(res.status).toBe(400)
  })

  it('stores the proposal, counts it as pending, and applies the replacement once', async () => {
    const { scope, page } = await setup('Suggesting apply')
    const created = await propose(scope, page.id, {
      blockId: 'b1',
      kind: 'replace',
      startOffset: 12,
      endOffset: 16,
      text: 'long',
      replacement: 'short',
    })
    expect(created.status).toBe(201)
    const { suggestion } = await created.json()

    const listed = await (
      await H.suggestions.GET(req(`pages/${page.id}/suggestions?${scope}`), ctx(page.id))
    ).json()
    expect(listed.pendingCount).toBe(1)
    expect(listed.suggestions[0]).toMatchObject({
      kind: 'replace',
      payload: { replacement: 'short' },
    })

    const accepted = await H.accept.POST(
      req(`pages/${page.id}/suggestions/${suggestion.id}/accept?${scope}`, 'POST', {
        blockText: 'The plan is long.',
      }),
      ctx(page.id, suggestion.id),
    )
    expect(accepted.status).toBe(200)
    expect((await accepted.json()).blockText).toBe('The plan is short.')

    const after = await (
      await H.suggestions.GET(req(`pages/${page.id}/suggestions?${scope}`), ctx(page.id))
    ).json()
    expect(after.pendingCount).toBe(0)
    expect(after.suggestions[0].state).toBe('accepted')
  })
})
