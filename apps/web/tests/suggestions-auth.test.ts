/**
 * The suggestion routes require an owner session (spec 09 COL-037, merge gate). They were the one
 * collaboration surface without the check; these cases pin the 401 on all three routes and the owner
 * path that still works end to end.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'sug-auth-')), 'db.sqlite')

let H: {
  suggestions: typeof import('@/server/handlers/pages/[id]/suggestions/route')
  accept: typeof import('@/server/handlers/pages/[id]/suggestions/[suggestionId]/accept/route')
  reject: typeof import('@/server/handlers/pages/[id]/suggestions/[suggestionId]/reject/route')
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
    reject: await import('@/server/handlers/pages/[id]/suggestions/[suggestionId]/reject/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
  }
})

async function setup(name = 'Suggestion auth') {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(
      req(`pages?${scope}`, 'POST', { title: 'Plan', markdown: 'The plan is long.' }),
    )
  ).json()
  return { scope, page }
}

const body = {
  blockId: 'b1',
  kind: 'delete' as const,
  startOffset: 12,
  endOffset: 16,
  text: 'long',
}

describe('suggestion routes require the owner session', () => {
  it('answers 401 on all three routes without one', async () => {
    const { scope, page } = await setup()
    expect(
      (
        await H.suggestions.GET(
          req(`pages/${page.id}/suggestions?${scope}`, 'GET', undefined, {}),
          ctx(page.id),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await H.suggestions.POST(
          req(`pages/${page.id}/suggestions?${scope}`, 'POST', body, {}),
          ctx(page.id),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await H.accept.POST(
          req(
            `pages/${page.id}/suggestions/sug-1/accept?${scope}`,
            'POST',
            { blockText: 'The plan is long.' },
            {},
          ),
          ctx(page.id, 'sug-1'),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await H.reject.POST(
          req(`pages/${page.id}/suggestions/sug-1/reject?${scope}`, 'POST', undefined, {}),
          ctx(page.id, 'sug-1'),
        )
      ).status,
    ).toBe(401)
  })

  it('still lets the owner propose, reject and accept', async () => {
    const { scope, page } = await setup('Suggestion owner')
    const created = await H.suggestions.POST(
      req(`pages/${page.id}/suggestions?${scope}`, 'POST', body),
      ctx(page.id),
    )
    expect(created.status).toBe(201)
    const { suggestion } = await created.json()

    const rejected = await H.reject.POST(
      req(`pages/${page.id}/suggestions/${suggestion.id}/reject?${scope}`, 'POST'),
      ctx(page.id, suggestion.id),
    )
    expect(rejected.status).toBe(200)

    const second = await (
      await H.suggestions.POST(
        req(`pages/${page.id}/suggestions?${scope}`, 'POST', body),
        ctx(page.id),
      )
    ).json()
    const accepted = await H.accept.POST(
      req(`pages/${page.id}/suggestions/${second.suggestion.id}/accept?${scope}`, 'POST', {
        blockText: 'The plan is long.',
      }),
      ctx(page.id, second.suggestion.id),
    )
    expect(accepted.status).toBe(200)
    expect((await accepted.json()).blockText).toBe('The plan is .')

    const listed = await (
      await H.suggestions.GET(req(`pages/${page.id}/suggestions?${scope}`), ctx(page.id))
    ).json()
    expect(listed.suggestions.map((row: { state: string }) => row.state).sort()).toEqual([
      'accepted',
      'rejected',
    ])
  })
})
