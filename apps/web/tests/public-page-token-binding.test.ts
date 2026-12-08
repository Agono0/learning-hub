/**
 * A public page token serves the page it was minted for, and nothing else (spec 04 PGS-290, PGS-295).
 *
 * `pages-publish-api.test.ts` already proves the two failures that matter most: a regenerated address
 * stops serving the old token at once (its step 6), and a takedown answers 404 on the next request
 * (its step 8). What neither of those can show is the binding itself, because that suite publishes
 * one page. A token is looked up by hash against a publish row, so "the token names this page" is
 * only proven when a second page exists and the first token does not answer for it.
 *
 * Two pages, both published, then:
 *   - each token serves its own page and not the other's;
 *   - rotating one page's address leaves the other page's token alone, and the new token serves the
 *     rotated page, still not the other one.
 *
 * The owner's requests carry the real owner session, and the visitors carry no credentials at all,
 * the same shape the publish suite uses.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'pages-token-binding-')), 'db.sqlite')

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const publicReq = (path: string) =>
  new Request(`http://localhost/api/${path}`, { headers: { 'x-forwarded-for': '203.0.113.9' } })

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const tokenCtx = (token: string) => ({ params: Promise.resolve({ token }) })

it('a token serves the page it was minted for and not the other published page', async () => {
  const pages = await import('@/server/handlers/pages/route')
  const linkAccess = await import('@/server/handlers/pages/[id]/link-access/route')
  const publish = await import('@/server/handlers/pages/[id]/publish/route')
  const publicPages = await import('@/server/handlers/public/pages/[token]/route')
  const workspaces = await import('@/server/handlers/workspaces/route')

  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Binding' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`

  const publishPage = async (title: string) => {
    const doc = (
      await (
        await pages.POST(
          req(`pages?${scope}`, 'POST', {
            title,
            markdown: `# ${title}\n\n${title} body\n`,
          }),
        )
      ).json()
    ).page
    expect(
      (await linkAccess.POST(req(`pages/${doc.id}/link-access?${scope}`, 'POST', { state: 'anyone' }), ctx(doc.id)))
        .status,
    ).toBe(200)
    const published = await publish.POST(
      req(`pages/${doc.id}/publish?${scope}`, 'POST', { searchIndex: false }),
      ctx(doc.id),
    )
    expect(published.status).toBe(200)
    return { doc, token: (await published.json()).publish.token as string }
  }

  const first = await publishPage('First handbook')
  const second = await publishPage('Second handbook')
  expect(first.token).not.toBe(second.token)

  const titleAt = async (token: string) => {
    const res = await publicPages.GET(publicReq(`public/pages/${token}`), tokenCtx(token))
    if (res.status !== 200) return res.status
    const body = (await res.json()) as { page: { title: string } }
    return body.page.title
  }

  // Each address answers for its own page, and only its own.
  expect(await titleAt(first.token)).toBe('First handbook')
  expect(await titleAt(second.token)).toBe('Second handbook')

  // Rotating the first page's address kills the first token, leaves the second alone, and the new
  // token still serves the first page rather than the one that happens to be published beside it.
  const rotated = await publish.POST(
    req(`pages/${first.doc.id}/publish?${scope}`, 'POST', { regenerate: true }),
    ctx(first.doc.id),
  )
  expect(rotated.status).toBe(200)
  const nextToken = (await rotated.json()).publish.token as string
  expect(nextToken).not.toBe(first.token)
  expect(await titleAt(first.token)).toBe(404)
  expect(await titleAt(nextToken)).toBe('First handbook')
  expect(await titleAt(second.token)).toBe('Second handbook')
})
