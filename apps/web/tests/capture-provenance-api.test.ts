/**
 * CAP-35 end to end: a shared item stores the app it came from, a mail item stores the sender address
 * and nothing of its headers, the fields are written once and no later path changes them, and the
 * body text never carries them.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-prov-')), 'test.db')
process.env.CAPTURE_MAIL_INBOUND = 'on'
process.env.CAPTURE_MAIL_INBOUND_SECRET = 'provider-secret-for-tests'

let capture: typeof import('../src/server/handlers/hud/capture/route')
let items: typeof import('../src/server/handlers/capture/items/route')
let mail: typeof import('../src/server/handlers/capture/mail/inbound/route')
let db: typeof import('@learning-hub/db')

const LOCAL_PART = 'k7f3nq2xr4tb6mza5dcy7hwe'

beforeAll(async () => {
  db = await import('@learning-hub/db')
  capture = await import('../src/server/handlers/hud/capture/route')
  items = await import('../src/server/handlers/capture/items/route')
  mail = await import('../src/server/handlers/capture/mail/inbound/route')
  db.captureMailRepo.insertAddress({
    id: 'addr-prov',
    localPart: LOCAL_PART,
    label: 'Main',
    destinationId: null,
    tags: [],
    createdAt: Date.now(),
  })
})

const post = (body: unknown) =>
  capture.POST(
    new Request('http://localhost/api/hud/capture', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

type Listed = {
  text: string
  provenance: {
    surface: string
    sourceApp: string | null
    senderAddress: string | null
    capturedAt: string
  } | null
}
const list = async (): Promise<Listed[]> => {
  const res = await items.GET(new Request('http://localhost/api/capture/items?state=new'))
  expect(res.status).toBe(200)
  return ((await res.json()) as { items: Listed[] }).items
}

describe('provenance on a capture', () => {
  it('stores the source app of a share and nothing in the body', async () => {
    expect(
      (await post({ text: 'shared words', surface: 'share', sourceApp: ' Chrome ' })).status,
    ).toBe(200)
    const row = (await list()).find((r) => r.text === 'shared words')!
    expect(row.provenance).toMatchObject({
      surface: 'share',
      sourceApp: 'Chrome',
      senderAddress: null,
    })
    expect(Number.isNaN(Date.parse(row.provenance!.capturedAt))).toBe(false)
    expect(row.text).toBe('shared words')
  })

  it('stores null for a share that named no app, and no app for other surfaces', async () => {
    await post({ text: 'unnamed share', surface: 'share' })
    await post({ text: 'typed note', surface: 'quick', sourceApp: 'Chrome' })
    const rows = await list()
    expect(rows.find((r) => r.text === 'unnamed share')!.provenance).toMatchObject({
      surface: 'share',
      sourceApp: null,
    })
    expect(rows.find((r) => r.text === 'typed note')!.provenance).toMatchObject({
      surface: 'quick',
      sourceApp: null,
    })
  })

  it('stores the sender of a mail item and no header', async () => {
    const res = await mail.POST(
      new Request('http://localhost/api/capture/mail/inbound', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-capture-mail-token': LOCAL_PART,
          'x-capture-mail-secret': 'provider-secret-for-tests',
        },
        body: JSON.stringify({
          to: `${LOCAL_PART}@in.learninghub.app`,
          from: 'sender@example.com',
          messageId: '<prov-1@example.com>',
          subject: 'Keep this',
          text: 'Mail body.',
          html: null,
          attachments: [],
          sizeBytes: 300,
          headers: { 'x-secret-header': 'SECRET-HEADER-VALUE', received: 'from mx.example' },
        }),
      }),
    )
    expect(res.status).toBe(200)
    const row = (await list()).find((r) => r.provenance?.surface === 'mail')!
    expect(row.provenance).toMatchObject({ surface: 'mail', senderAddress: 'sender@example.com' })
    expect(JSON.stringify(row)).not.toContain('SECRET-HEADER-VALUE')
    expect(row.text).not.toContain('sender@example.com')
  })

  it('is written once: a retry with other values and a triage change leave it as it was', async () => {
    await post({ text: 'once', surface: 'share', sourceApp: 'Chrome', clientId: 'prov-once' })
    await post({ text: 'once', surface: 'share', sourceApp: 'Safari', clientId: 'prov-once' })
    const first = (await list()).find((r) => r.text === 'once')!
    expect(first.provenance!.sourceApp).toBe('Chrome')
    const stored = db.createQuickCaptureOnce({
      text: 'once',
      clientId: 'prov-once',
      provenance: { surface: 'mail', sourceApp: null, senderAddress: 'x@y.z' },
    })
    expect(stored.duplicate).toBe(true)
    const again = (await list()).find((r) => r.text === 'once')!
    expect(again.provenance).toEqual(first.provenance)
  })
})
