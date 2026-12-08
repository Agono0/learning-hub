/**
 * /api/capture/mail/settings (spec 17.07 CST-005, 17.04 EML-001..004, 17.12 WFD-007).
 *
 * One read for the whole section, one action per POST: an alias up to the ten cap, an address turned
 * off, a sender added to either list or unblocked, and held mail kept or deleted. Every answer comes
 * from the rows the receiver writes, so the panel and the receiver cannot disagree.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-capture-mail-settings-')),
  'test.db',
)

let route: typeof import('../src/server/handlers/capture/mail/settings/route')
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('../src/server/handlers/capture/mail/settings/route')
  db.captureMailRepo.insertAddress({
    id: 'addr-main',
    localPart: 'mainlocalpartvalue',
    label: 'Main',
    destinationId: null,
    tags: [],
    createdAt: Date.now() - 60_000,
  })
})

const get = () => route.GET(new Request('http://localhost/api/capture/mail/settings'))
const post = (body: unknown) =>
  route.POST(
    new Request('http://localhost/api/capture/mail/settings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('the section in one read', () => {
  it('flags the main address and lists the rest as aliases', async () => {
    const res = await get()
    expect(res.status).toBe(200)
    const body = await res.json()
    const main = body.addresses.find((entry: { main: boolean }) => entry.main)
    expect(main.address).toBe('mainlocalpartvalue@in.learninghub.app')
    expect(body.aliasLimit).toBe(10)
    expect(body.usage.messages.limit).toBe(200)
    expect(body.rotation.hours).toBe(24)
  })

  it('refuses an unauthenticated read', async () => {
    const res = await route.GET(
      new globalThis.Request('http://localhost/api/capture/mail/settings'),
    )
    expect(res.status).toBe(401)
  })
})

describe('aliases', () => {
  it('adds an alias with its own label', async () => {
    const res = await post({ action: 'add-alias', label: 'Newsletters' })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.address).toMatch(/@in\.learninghub\.app$/)
    const after = await (await get()).json()
    expect(after.addresses.some((entry: { label: string }) => entry.label === 'Newsletters')).toBe(
      true,
    )
  })

  it('stores the destination and tags, and refuses a deck that does not exist', async () => {
    const raw = db.getRawDb()
    raw
      .prepare(
        "INSERT INTO decks (id, name, created_at) VALUES (4242, 'Deck A', '2026-12-01T00:00:00.000Z')",
      )
      .run()
    const bad = await post({ action: 'add-alias', label: 'Nowhere', destinationId: '999999' })
    expect(bad.status).toBe(400)
    expect((await bad.json()).code).toBe('unknown_destination')
    const ok = await post({
      action: 'add-alias',
      label: 'Recipes',
      destinationId: '4242',
      tags: ['food', ' food '],
    })
    expect(ok.status).toBe(200)
    const after = await (await get()).json()
    const row = after.addresses.find((entry: { label: string }) => entry.label === 'Recipes')
    expect(row.destinationId).toBe('4242')
    expect(row.tags).toEqual(['food'])
  })

  it('refuses an eleventh alias', async () => {
    for (let index = 0; index < 8; index += 1) {
      await post({ action: 'add-alias', label: `Alias ${index}` })
    }
    const res = await post({ action: 'add-alias', label: 'One too many' })
    expect(res.status).toBe(409)
    expect((await res.json()).reason).toBe('alias_limit:10')
  })

  it('changes the main address once a day, and keeps the old one for its grace period', async () => {
    // The address that was main is turned off, and an older one that is still on becomes main.
    db.captureMailRepo.revokeAddress('addr-main', Date.now())
    db.captureMailRepo.insertAddress({
      id: 'addr-old',
      localPart: 'olderlocalpartvalue',
      label: 'Main',
      destinationId: null,
      tags: [],
      createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
    })
    const before = await (await get()).json()
    const wasMain = before.addresses.find((entry: { main: boolean }) => entry.main)
    const res = await post({ action: 'rotate-address' })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.address).toMatch(/@in\.learninghub\.app$/)
    const after = await (await get()).json()
    const nowMain = after.addresses.find((entry: { main: boolean }) => entry.main)
    expect(nowMain.address).not.toBe(wasMain.address)
    // Once a day: a second change on the same day is refused with the time it is next allowed.
    const again = await post({ action: 'rotate-address' })
    expect(again.status).toBe(429)
    expect((await again.json()).code).toBe('too_soon')
  })

  it('turns an address off so it stops accepting mail', async () => {
    const before = await (await get()).json()
    const alias = before.addresses.find((entry: { main: boolean }) => !entry.main)
    const res = await post({ action: 'revoke-address', id: alias.id })
    expect(res.status).toBe(200)
    const after = await (await get()).json()
    const revoked = after.addresses.find((entry: { id: string }) => entry.id === alias.id)
    expect(revoked.revokedAt).not.toBeNull()
  })
})

describe('sender lists', () => {
  it('stores a domain and removes it again', async () => {
    const added = await post({ action: 'add-rule', list: 'block', rule: 'Spam.Example' })
    expect(added.status).toBe(200)
    expect((await added.json()).rule).toBe('spam.example')
    const listed = await (await get()).json()
    expect(listed.rules.block.map((entry: { rule: string }) => entry.rule)).toContain(
      'spam.example',
    )
    const removed = await post({ action: 'remove-rule', list: 'block', rule: 'spam.example' })
    expect(removed.status).toBe(200)
    const after = await (await get()).json()
    expect(after.rules.block).toHaveLength(0)
  })

  it('refuses something that is neither an address nor a domain', async () => {
    const res = await post({ action: 'add-rule', list: 'allow', rule: 'not a rule' })
    expect(res.status).toBe(400)
    expect((await res.json()).code).toBe('invalid')
  })

  it('answers 404 when the entry to remove is not there', async () => {
    const res = await post({ action: 'remove-rule', list: 'allow', rule: 'nobody@example.com' })
    expect(res.status).toBe(404)
  })
})

describe('mailLive', () => {
  afterEach(() => {
    delete process.env.CAPTURE_MAIL_INBOUND
    delete process.env.CAPTURE_MAIL_INBOUND_SECRET
  })

  it('reports mail-in as off unless the flag is on and the secret is set', async () => {
    delete process.env.CAPTURE_MAIL_INBOUND
    delete process.env.CAPTURE_MAIL_INBOUND_SECRET
    expect((await (await get()).json()).mailLive).toBe(false)
    // The flag without the secret is a half-configured deployment: still not live.
    process.env.CAPTURE_MAIL_INBOUND = 'on'
    expect((await (await get()).json()).mailLive).toBe(false)
    process.env.CAPTURE_MAIL_INBOUND_SECRET = 'a-provider-secret'
    expect((await (await get()).json()).mailLive).toBe(true)
    process.env.CAPTURE_MAIL_INBOUND = 'off'
    expect((await (await get()).json()).mailLive).toBe(false)
  })
})

describe('held mail', () => {
  it('keeps a held message as one capture, and a second keep is idempotent', async () => {
    const id = db.captureMailRepo.hold({
      addressId: 'addr-main',
      messageId: '<held-1@example.com>',
      sender: 'busy@example.com',
      subject: 'Over the limit',
      body: 'The body that was held.',
      byteSize: 4096,
      reason: 'daily-messages',
      receivedAt: Date.now(),
    })
    const listed = await (await get()).json()
    expect(listed.heldCount).toBe(1)
    const row = listed.held.find((item: { subject: string }) => item.subject === 'Over the limit')
    expect(row).toBeTruthy()
    // The reason the receiver stored reaches the panel, as a catalog key rather than a code.
    expect(row.reason).toEqual({ key: 'capture.mail.hold.daily-messages', namesSender: false })
    const released = await post({ action: 'release-held', id })
    expect(released.status).toBe(200)
    const releaseId = (await released.json()).captureId
    expect(releaseId).toEqual(expect.any(Number))
    // Keep it means kept: one capture with the held body, the subject as its title, and the row
    // marked released.
    const kept = db
      .listAllQuickCaptures(500, true)
      .filter((item) => item.clientId === `mail-release:${id}`)
    expect(kept).toHaveLength(1)
    expect(kept[0]?.id).toBe(releaseId)
    expect(kept[0]?.text).toBe('The body that was held.')
    expect(kept[0]?.sourceTitle).toBe('Over the limit')
    expect(db.captureMailRepo.heldItem(id)?.releasedAt).not.toBeNull()
    // The row stays as the audit record and the message itself lives in the capture, so the two
    // content columns are cleared and the capture id is recorded where a second press can find it
    // (#7958).
    expect(db.captureMailRepo.heldItem(id)?.body).toBe('')
    expect(db.captureMailRepo.heldItem(id)?.subject).toBe('')
    expect(db.captureMailRepo.captureIdForMessage('addr-main', '<held-1@example.com>')).toBe(
      releaseId,
    )
    const after = await (await get()).json()
    expect(after.heldCount).toBe(0)
    expect(after.held).toHaveLength(0)
    // Pressing twice creates one item: the second answer names the same capture and stores nothing.
    const again = await post({ action: 'release-held', id })
    expect(again.status).toBe(200)
    expect((await again.json()).captureId).toBe(releaseId)
    expect(
      db.listAllQuickCaptures(500, true).filter((item) => item.clientId === `mail-release:${id}`),
    ).toHaveLength(1)
  })

  it('refuses a row released before the capture was recorded, because its body is gone for good', async () => {
    const id = db.captureMailRepo.hold({
      addressId: 'addr-main',
      messageId: '<held-prior-release@example.com>',
      sender: 'old@example.com',
      subject: 'Released by an older build',
      body: 'The body this row used to carry.',
      byteSize: 2048,
      reason: 'daily-messages',
      receivedAt: Date.now(),
    })
    // A release that predates this change: the row was marked released and no capture was recorded
    // on the message row, so there is nothing to answer a second press with.
    db.captureMailRepo.markHeldReleased(id, Date.now())
    const res = await post({ action: 'release-held', id })
    expect(res.status).toBe(409)
    expect((await res.json()).code).toBe('body_missing')
  })

  it('refuses to keep a held message whose body is gone, and leaves the row in place', async () => {
    const id = db.captureMailRepo.hold({
      addressId: 'addr-main',
      messageId: '<held-no-body@example.com>',
      sender: 'old@example.com',
      subject: 'An old row',
      body: '',
      byteSize: 512,
      reason: 'daily-bytes',
      receivedAt: Date.now(),
    })
    const before = db.listAllQuickCaptures(500, true).length
    const res = await post({ action: 'release-held', id })
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ ok: false, code: 'body_missing' })
    // The row is not marked resolved and still counts as held, and nothing was captured.
    expect(db.captureMailRepo.heldItem(id)?.releasedAt).toBeNull()
    expect((await (await get()).json()).heldCount).toBe(1)
    expect(db.listAllQuickCaptures(500, true)).toHaveLength(before)
  })

  it('deletes a held message and drops its body', async () => {
    const id = db.captureMailRepo.hold({
      addressId: 'addr-main',
      messageId: '<held-2@example.com>',
      sender: 'busy@example.com',
      subject: 'Delete me',
      body: 'Gone.',
      byteSize: 1024,
      reason: 'daily-bytes',
      receivedAt: Date.now(),
    })
    const res = await post({ action: 'delete-held', id })
    expect(res.status).toBe(200)
    const row = db.captureMailRepo.heldItem(id)
    expect(row?.body).toBe('')
    expect(row?.subject).toBe('')
  })
})
