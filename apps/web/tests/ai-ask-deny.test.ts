/**
 * LH-AUTH: a member denied a page cannot get its body out through the AI retrieval path.
 *
 * `/api/ai/ask` decided which pages to read with `pageRoleFor`, which built every grant row as an
 * allow and gave any seated member the owner role, so a deny never applied. The page body went into
 * the model prompt and came back in the answer. The model is stubbed to answer with its own prompt,
 * so what the model was given is exactly what the asker gets back.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession, setPageGrant } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

vi.mock('@/lib/ai', () => ({
  AIUnavailableError: class AIUnavailableError extends Error {},
  requireAI: async () => ({ generateText: async (input: { prompt: string }) => input.prompt }),
}))

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ai-ask-deny-')), 'db.sqlite')

const SECRET = 'DENYMARKBODY'
const OPEN = 'OPENMARKBODY'
let W = ''
let deniedId = ''
let openId = ''
const tokens: Record<string, string> = {}
let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  ask: typeof import('@/server/handlers/ai/ask/route')
  copy: typeof import('@/server/handlers/pages/[id]/copy/route')
}
const jsonReq = (who: string, path: string, body: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(who === 'owner'
        ? ownerHeaders()
        : {
            cookie: `lh_session=${encodeURIComponent(tokens[who] as string)}`,
            host: 'localhost',
            'sec-fetch-site': 'same-origin',
          }),
    },
    body: JSON.stringify(body),
  })
const ask = (who: string) =>
  H.ask.POST(
    jsonReq(who, `ai/ask?workspaceId=${W}`, {
      workspaceId: W,
      question: 'what do the pages say?',
      pages: [
        { pageId: deniedId, title: 'Hidden page' },
        { pageId: openId, title: 'Open page' },
      ],
    }),
  )

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    ask: await import('@/server/handlers/ai/ask/route'),
    copy: await import('@/server/handlers/pages/[id]/copy/route'),
  }
  W = (
    await (
      await H.workspaces.POST(jsonReq('owner', 'workspaces', { action: 'create', name: 'W1' }))
    ).json()
  ).workspace.id
  const mk = async (title: string, markdown: string) =>
    (
      await (
        await H.pages.POST(jsonReq('owner', `pages?workspaceId=${W}`, { title, markdown }))
      ).json()
    ).page.id as string
  openId = await mk('Open page', `visible ${OPEN}`)
  deniedId = await mk('Hidden page', `secret ${SECRET}`)
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-denied', role: 'editor' })
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-ok', role: 'editor' })
  for (const who of ['actor-denied', 'actor-ok'])
    tokens[who] = issueMemberSession({ workspaceId: W, principalId: who }).token
  setPageGrant({ pageId: deniedId, principalId: 'actor-denied', level: 'view', effect: 'deny' })
})

describe('ai/ask', () => {
  it('does not give a denied member the denied page body, and still answers from the open page', async () => {
    const res = await ask('actor-denied')
    const text = await res.text()
    expect(text).not.toContain(SECRET)
    expect(text).toContain(OPEN)
  })
  it('gives a member who may open both pages both bodies', async () => {
    const text = await (await ask('actor-ok')).text()
    expect(text).toContain(SECRET)
    expect(text).toContain(OPEN)
  })
  it('gives the owner both bodies', async () => {
    const text = await (await ask('owner')).text()
    expect(text).toContain(SECRET)
  })
})

describe('copy (the other caller of the old resolver)', () => {
  const copy = (who: string, id: string) =>
    H.copy.POST(jsonReq(who, `pages/${id}/copy?workspaceId=${W}`, { scope: 'page' }), {
      params: Promise.resolve({ id }),
    } as never)
  it('refuses a denied member and gives no body', async () => {
    const res = await copy('actor-denied', deniedId)
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(await res.text()).not.toContain(SECRET)
  })
  it('still copies for the owner', async () => {
    const res = await copy('owner', deniedId)
    expect(res.status).toBe(200)
    expect(await res.text()).toContain(SECRET)
  })
})
