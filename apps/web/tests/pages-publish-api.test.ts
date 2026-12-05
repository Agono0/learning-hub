/**
 * The publish surface over a real database (spec 04 PGS-290 to PGS-295): the switch needs the share
 * right, the address answers publicly with noindex, indexing and a new address change the answer at
 * once, a takedown is immediate, a private block never reaches a visitor, and a visitor's reports are
 * rate limited.
 *
 * Every owner request carries the real owner session (`ownerHeaders`), so `requirePrincipal` is
 * exercised rather than stubbed, and the public requests carry no credentials at all.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'pagespublish-')), 'db.sqlite')
// The public routes honour X-Forwarded-For only behind a declared proxy, so the test declares one
// and keeps telling visitors apart by the header.
process.env.LH_TRUSTED_PROXIES = '*'

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const publicReq = (path: string, method = 'GET', body?: unknown, ip = '203.0.113.9') =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      'x-forwarded-for': ip,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const tokenCtx = (token: string) => ({ params: Promise.resolve({ token }) })

it('publishes a page, serves it, and takes it down', async () => {
  const pages = await import('@/server/handlers/pages/route')
  const linkAccess = await import('@/server/handlers/pages/[id]/link-access/route')
  const publish = await import('@/server/handlers/pages/[id]/publish/route')
  const publicPages = await import('@/server/handlers/public/pages/[token]/route')
  const reports = await import('@/server/handlers/public/pages/[token]/report/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const db = await import('@learning-hub/db')

  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Publish' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  const doc = (
    await (
      await pages.POST(
        req(`pages?${scope}`, 'POST', {
          title: 'Handbook',
          markdown: '# Handbook\n\nPublic line\n',
        }),
      )
    ).json()
  ).page

  // 1. Without the share right there is nothing to publish, and nothing is stored.
  const refused = await publish.POST(
    req(`pages/${doc.id}/publish?${scope}`, 'POST', {}),
    ctx(doc.id),
  )
  expect(refused.status).toBe(403)
  expect(await refused.text()).toContain('link_not_public')
  const before = await (
    await publish.GET(req(`pages/${doc.id}/publish?${scope}`), ctx(doc.id))
  ).json()
  expect(before.publish.status).toBe('off')
  expect(before.canPublish).toBe(false)

  // 2. "Anyone with the link", then publish. The address carries no title.
  const link = await linkAccess.POST(
    req(`pages/${doc.id}/link-access?${scope}`, 'POST', { state: 'anyone' }),
    ctx(doc.id),
  )
  expect(link.status).toBe(200)

  const published = await publish.POST(
    req(`pages/${doc.id}/publish?${scope}`, 'POST', { searchIndex: false }),
    ctx(doc.id),
  )
  expect(published.status).toBe(200)
  const state = (await published.json()).publish
  expect(state.status).toBe('live')
  const token = state.token as string
  expect(token).toHaveLength(26)
  expect(token.toLowerCase()).not.toContain('handbook')
  expect(state.address).toBe(`/p/${token}`)

  // 3. A visitor with no credentials reads it, and is told not to index it.
  const served = await publicPages.GET(publicReq(`public/pages/${token}`), tokenCtx(token))
  expect(served.status).toBe(200)
  expect(served.headers.get('x-robots-tag')).toBe('noindex, nofollow')
  const payload = await served.json()
  expect(payload.page.title).toBe('Handbook')
  expect(payload.meta.robots).toBe('noindex, nofollow')
  expect(JSON.stringify(payload.page)).toContain('Public line')
  expect(JSON.stringify(payload.page)).not.toContain('comments')
  expect(served.headers.get('set-cookie')).toBeNull()

  // 4. Indexing on changes the answer on the next read.
  const indexing = await publish.PATCH(
    req(`pages/${doc.id}/publish?${scope}`, 'PATCH', { searchIndex: true }),
    ctx(doc.id),
  )
  expect(indexing.status).toBe(200)
  const indexed = await publicPages.GET(publicReq(`public/pages/${token}`), tokenCtx(token))
  expect(indexed.headers.get('x-robots-tag')).toBe('index, follow')

  // 5. A private block never reaches the visitor, and its children go with it.
  const blocks = db.readPageBlocks(doc.id)
  const paragraph = blocks.find((block) => block.type === 'paragraph')
  expect(paragraph).toBeDefined()
  db.updatePageBlock(doc.id, paragraph!.id, { props: { ...paragraph!.props, private: true } })
  const afterPrivate = await (
    await publicPages.GET(publicReq(`public/pages/${token}`), tokenCtx(token))
  ).json()
  expect(JSON.stringify(afterPrivate.page)).not.toContain('Public line')
  expect(afterPrivate.page.privateBlockCount).toBe(1)

  // 6. A new address stops the old one at once, and the old token is never issued again.
  const regenerated = await publish.POST(
    req(`pages/${doc.id}/publish?${scope}`, 'POST', { regenerate: true }),
    ctx(doc.id),
  )
  expect(regenerated.status).toBe(200)
  const nextToken = (await regenerated.json()).publish.token as string
  expect(nextToken).not.toBe(token)
  const old = await publicPages.GET(publicReq(`public/pages/${token}`), tokenCtx(token))
  expect(old.status).toBe(404)
  expect(
    (await publicPages.GET(publicReq(`public/pages/${nextToken}`), tokenCtx(nextToken))).status,
  ).toBe(200)

  // 7. Reports are accepted three times an hour from one address, then refused.
  for (let i = 0; i < 3; i += 1) {
    const report = await reports.POST(
      publicReq(`public/pages/${nextToken}/report`, 'POST', { reason: 'spam' }),
      tokenCtx(nextToken),
    )
    expect(report.status).toBe(202)
  }
  const limited = await reports.POST(
    publicReq(`public/pages/${nextToken}/report`, 'POST', { reason: 'spam' }),
    tokenCtx(nextToken),
  )
  expect(limited.status).toBe(429)

  // 7b. The cap is per address: another visitor can still report the same page.
  const otherVisitor = await reports.POST(
    publicReq(`public/pages/${nextToken}/report`, 'POST', { reason: 'wrong' }, '198.51.100.4'),
    tokenCtx(nextToken),
  )
  expect(otherVisitor.status).toBe(202)

  // 7c. A report larger than a sentence is refused before it is read.
  const huge = await reports.POST(
    publicReq(
      `public/pages/${nextToken}/report`,
      'POST',
      { reason: 'other', detail: 'x'.repeat(5000) },
      '198.51.100.5',
    ),
    tokenCtx(nextToken),
  )
  expect([413, 400]).toContain(huge.status)

  // 8. Taking it down answers 404 on the next request, and the address is kept for next time.
  const taken = await publish.DELETE(
    req(`pages/${doc.id}/publish?${scope}`, 'DELETE', {}),
    ctx(doc.id),
  )
  expect(taken.status).toBe(200)
  expect(
    (await publicPages.GET(publicReq(`public/pages/${nextToken}`), tokenCtx(nextToken))).status,
  ).toBe(404)
  const after = await (
    await publish.GET(req(`pages/${doc.id}/publish?${scope}`), ctx(doc.id))
  ).json()
  expect(after.publish.status).toBe('gone')
  // Reading the state back never returns an address: the row holds only its hash.
  expect(after.publish.token).toBeNull()
  expect(after.publish.address).toBeNull()
  // The address is shown once and never stored, so a page published again gets a new one and the
  // address the owner lost stays dead.
  const republished = await publish.POST(
    req(`pages/${doc.id}/publish?${scope}`, 'POST', {}),
    ctx(doc.id),
  )
  const republishedState = (await republished.json()).publish
  expect(republishedState.status).toBe('live')
  expect(republishedState.token).not.toBe(nextToken)
  expect(
    (await publicPages.GET(publicReq(`public/pages/${nextToken}`), tokenCtx(nextToken))).status,
  ).toBe(404)

  // 9. An expiry date in the past stops the address on the next read, with the same body.
  const live = db.getPublishedPage(doc.id)
  expect(live).not.toBeNull()
  db.savePublishedPage({ ...live!, expiresAt: Date.now() - 1000 })
  const expired = await publicPages.GET(publicReq(`public/pages/${nextToken}`), tokenCtx(nextToken))
  expect(expired.status).toBe(404)
  const missing = await publicPages.GET(
    publicReq('public/pages/ZZZZZZZZZZZZZZZZZZZZZZZZZZ'),
    tokenCtx('ZZZZZZZZZZZZZZZZZZZZZZZZZZ'),
  )
  expect(await expired.text()).toBe(await missing.text())
})

it('serves a member and refuses a stranger when the owner turns guest sessions off', async () => {
  const pages = await import('@/server/handlers/pages/route')
  const linkAccess = await import('@/server/handlers/pages/[id]/link-access/route')
  const publish = await import('@/server/handlers/pages/[id]/publish/route')
  const publicPages = await import('@/server/handlers/public/pages/[token]/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const workspace = await import('@/server/handlers/workspaces/[id]/route')

  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Guestless' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  const doc = (
    await (
      await pages.POST(
        req(`pages?${scope}`, 'POST', {
          title: 'Handbook',
          markdown: '# Handbook\n\nPublic line\n',
        }),
      )
    ).json()
  ).page
  await linkAccess.POST(
    req(`pages/${doc.id}/link-access?${scope}`, 'POST', { state: 'anyone' }),
    ctx(doc.id),
  )
  const state = (
    await (
      await publish.POST(req(`pages/${doc.id}/publish?${scope}`, 'POST', {}), ctx(doc.id))
    ).json()
  ).publish
  const token = state.token as string

  // 1. A fresh workspace serves its links (the switch starts on, so existing links keep working).
  // The owner turns it off: a reader with no seat then gets the neutral 404, and it is the same
  // answer, byte for byte, that a wrong address gets.
  const open = await publicPages.GET(publicReq(`public/pages/${token}`), tokenCtx(token))
  expect(open.status).toBe(200)
  const off = await workspace.PATCH(
    req(`workspaces/${w.workspace.id}`, 'PATCH', { guestSessions: false }),
    ctx(w.workspace.id),
  )
  expect(off.status).toBe(200)
  const stranger = await publicPages.GET(publicReq(`public/pages/${token}`), tokenCtx(token))
  expect(stranger.status).toBe(404)
  const strangerBody = await stranger.text()
  const unknown = await publicPages.GET(
    publicReq('public/pages/aaaaaaaaaaaaaaaaaaaaaaaaaa'),
    tokenCtx('aaaaaaaaaaaaaaaaaaaaaaaaaa'),
  )
  expect(unknown.status).toBe(stranger.status)
  expect(await unknown.text()).toBe(strangerBody)
  for (const header of ['x-robots-tag', 'cache-control', 'referrer-policy'])
    expect(unknown.headers.get(header)).toBe(stranger.headers.get(header))

  // 2. The workspace owner holds a seat, so the same link is served to them: no guest session, no
  // banner, and nothing ephemeral, because the switch is about readers with no seat.
  const member = await publicPages.GET(req(`public/pages/${token}`), tokenCtx(token))
  expect(member.status).toBe(200)
  const memberPayload = await member.json()
  expect(memberPayload.member).toBe(true)
  expect(memberPayload.guest.allows).toBe(false)
  expect(JSON.stringify(memberPayload.page)).toContain('Public line')

  // 3. Turning the switch back on serves the stranger as a guest, and the payload says so.
  const on = await workspace.PATCH(
    req(`workspaces/${w.workspace.id}`, 'PATCH', { guestSessions: true }),
    ctx(w.workspace.id),
  )
  expect(on.status).toBe(200)
  const guest = await publicPages.GET(publicReq(`public/pages/${token}`), tokenCtx(token))
  expect(guest.status).toBe(200)
  const guestPayload = await guest.json()
  expect(guestPayload.member).toBe(false)
  expect(guestPayload.guest.allows).toBe(true)
  expect(JSON.stringify(guestPayload.page)).toContain('Public line')
})

it('answers the same 404 for an address that never existed', async () => {
  const publicPages = await import('@/server/handlers/public/pages/[token]/route')
  const unknown = await publicPages.GET(
    publicReq('public/pages/ZZZZZZZZZZZZ'),
    tokenCtx('ZZZZZZZZZZZZ'),
  )
  expect(unknown.status).toBe(404)
  expect(await unknown.text()).not.toContain('title')
  const malformed = await publicPages.GET(
    publicReq('public/pages/not-a-token'),
    tokenCtx('not-a-token'),
  )
  expect(malformed.status).toBe(404)
})
