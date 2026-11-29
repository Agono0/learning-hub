import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  acceptCapture,
  cards,
  createQuickCapture,
  decks,
  deferCapture,
  discardCapture,
  initDb,
  mergeBackup,
  listInbox,
  listQuickCaptures,
  markQuickCaptureProcessed,
  notes,
  quickCaptures,
  restoreCapture,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
let deckId: number
const TODAY = '2026-12-01'

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-inbox-'))
  db = await initDb({ path: join(tmp, 'inbox.db') })
  setDb(db)
  deckId = db.insert(decks).values({ name: 'Inbox deck' }).returning().all()[0]!.id
})

beforeEach(() => {
  db.delete(cards).run()
  db.delete(notes).run()
  db.delete(quickCaptures).run()
})

afterAll(() => {
  try {
    ;(db as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

const row = (id: number) => db.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()!

describe('accept as note', () => {
  it('creates one note and stamps the capture in the same transaction', () => {
    const c = createQuickCapture({ text: 'Read about spacing\nmore detail' })
    const r = acceptCapture(c.id, { destination: 'note' }, { today: TODAY })
    expect(r.ok).toBe(true)
    const note = db.select().from(notes).all()
    expect(note).toHaveLength(1)
    expect(note[0]).toMatchObject({
      title: 'Read about spacing',
      content: 'Read about spacing\nmore detail',
    })
    expect(row(c.id)).toMatchObject({
      triageState: 1,
      processed: true,
      acceptedRef: `note:${note[0]!.id}`,
    })
    expect(row(c.id).acceptedAt).not.toBeNull()
  })

  it('a typed title wins, and a repeat accept is 409 with one note', () => {
    const c = createQuickCapture({ text: 'body' })
    acceptCapture(c.id, { destination: 'note', title: '  Mine  ' }, { today: TODAY })
    expect(db.select().from(notes).all()[0]!.title).toBe('Mine')
    const again = acceptCapture(c.id, { destination: 'note' }, { today: TODAY })
    expect(again).toMatchObject({ ok: false, status: 409 })
    expect(db.select().from(notes).all()).toHaveLength(1)
  })

  it('an unknown capture is 404', () => {
    expect(acceptCapture(9999, { destination: 'note' })).toEqual({
      ok: false,
      status: 404,
      error: 'No capture with that id.',
    })
  })
})

describe('accept as card', () => {
  it('creates one card with source capture and source key, and stamps the capture', () => {
    const c = createQuickCapture({ text: 'idea' })
    const r = acceptCapture(
      c.id,
      { destination: 'card', deckId, front: ' Q ', back: ' A ' },
      { today: TODAY },
    )
    expect(r.ok).toBe(true)
    const made = db.select().from(cards).all()
    expect(made).toHaveLength(1)
    expect(made[0]).toMatchObject({
      deckId,
      type: 'basic',
      source: 'capture',
      sourceKey: `capture:${c.id}`,
      content: { basic: { front: 'Q', back: 'A' } },
    })
    expect(row(c.id)).toMatchObject({ triageState: 1, acceptedRef: `card:${made[0]!.id}` })
  })

  it('a second accept is 409 and the card count stays 1', () => {
    const c = createQuickCapture({ text: 'idea' })
    acceptCapture(c.id, { destination: 'card', deckId, front: 'Q', back: 'A' })
    const again = acceptCapture(c.id, { destination: 'card', deckId, front: 'Q', back: 'A' })
    expect(again).toMatchObject({ ok: false, status: 409 })
    expect(db.select().from(cards).all()).toHaveLength(1)
  })

  it('an empty back is 400 and writes nothing', () => {
    const c = createQuickCapture({ text: 'idea' })
    const r = acceptCapture(c.id, { destination: 'card', deckId, front: 'Q', back: '   ' })
    expect(r).toMatchObject({ ok: false, status: 400 })
    expect(db.select().from(cards).all()).toHaveLength(0)
    expect(row(c.id).triageState).toBe(0)
  })

  it('an unknown deck is 404 and the capture stays new', () => {
    const c = createQuickCapture({ text: 'idea' })
    const r = acceptCapture(c.id, { destination: 'card', deckId: 987654, front: 'Q', back: 'A' })
    expect(r).toMatchObject({ ok: false, status: 404, error: 'No deck with that id.' })
    expect(row(c.id)).toMatchObject({ triageState: 0, processed: false, acceptedRef: null })
  })

  it('a failure after the card insert rolls the card back and leaves the capture new', () => {
    const c = createQuickCapture({ text: 'idea' })
    // A trigger makes the capture UPDATE fail after the card INSERT already ran in the transaction.
    db.$client.exec(
      "CREATE TRIGGER fail_accept BEFORE UPDATE ON quick_captures BEGIN SELECT RAISE(ABORT, 'forced'); END;",
    )
    try {
      expect(() =>
        acceptCapture(c.id, { destination: 'card', deckId, front: 'Q', back: 'A' }),
      ).toThrow()
    } finally {
      db.$client.exec('DROP TRIGGER fail_accept;')
    }
    expect(db.select().from(cards).all()).toHaveLength(0)
    expect(row(c.id).triageState).toBe(0)
  })
})

describe('defer', () => {
  it('accepts 30 days, rejects 31 days, today and the past, and replaces an earlier date', () => {
    const c = createQuickCapture({ text: 'later' })
    expect(deferCapture(c.id, '2026-12-31', { today: TODAY }).ok).toBe(true)
    expect(deferCapture(c.id, '2027-01-01', { today: TODAY })).toMatchObject({
      ok: false,
      status: 400,
    })
    expect(deferCapture(c.id, TODAY, { today: TODAY })).toMatchObject({ ok: false, status: 400 })
    expect(deferCapture(c.id, '2026-11-30', { today: TODAY })).toMatchObject({
      ok: false,
      status: 400,
    })
    expect(deferCapture(c.id, '2026-12-02', { today: TODAY }).ok).toBe(true)
    expect(row(c.id)).toMatchObject({
      triageState: 2,
      deferredUntil: '2026-12-02',
      processed: true,
    })
  })

  it('returns as new on its day and not the day before', () => {
    const c = createQuickCapture({ text: 'later' })
    deferCapture(c.id, '2026-12-05', { today: TODAY })
    expect(listInbox({ state: 'new', today: '2026-12-04' })).toHaveLength(0)
    expect(listInbox({ state: 'deferred', today: '2026-12-04' })).toHaveLength(1)
    expect(listInbox({ state: 'new', today: '2026-12-05' }).map((i) => i.id)).toEqual([c.id])
    expect(row(c.id).triageState).toBe(2)
  })

  it('an impossible calendar date is 400', () => {
    const c = createQuickCapture({ text: 'later' })
    expect(deferCapture(c.id, '2026-02-30', { today: TODAY })).toMatchObject({
      ok: false,
      status: 400,
    })
  })
})

describe('discard and restore', () => {
  it('hides a capture and restores it as it was', () => {
    const c = createQuickCapture({ text: 'maybe' })
    expect(discardCapture(c.id, { today: TODAY }).ok).toBe(true)
    expect(listInbox({ today: TODAY })).toHaveLength(0)
    expect(listInbox({ includeDiscarded: true, today: TODAY })).toHaveLength(1)
    expect(row(c.id)).toMatchObject({ triageState: 3, processed: true })
    expect(restoreCapture(c.id, { today: TODAY }).ok).toBe(true)
    expect(row(c.id)).toMatchObject({ triageState: 0, processed: false, discardedAt: null })
    expect(listInbox({ today: TODAY }).map((i) => i.id)).toEqual([c.id])
  })

  it('restoring a capture that is not discarded is 409; accepting a discarded one is 409', () => {
    const c = createQuickCapture({ text: 'maybe' })
    expect(restoreCapture(c.id)).toMatchObject({ ok: false, status: 409 })
    discardCapture(c.id)
    expect(acceptCapture(c.id, { destination: 'note' })).toMatchObject({ ok: false, status: 409 })
  })
})

describe('compatibility with the legacy quick capture functions', () => {
  it('keeps processed in step so the legacy list shows only new captures', () => {
    const a = createQuickCapture({ text: 'a' })
    const b = createQuickCapture({ text: 'b' })
    const c = createQuickCapture({ text: 'c' })
    discardCapture(a.id)
    deferCapture(b.id, '2026-12-05', { today: TODAY })
    expect(listQuickCaptures().map((x) => x.id)).toEqual([c.id])
  })

  it('a legacy processed=true on a new row reads as accepted without a write-back', () => {
    const c = createQuickCapture({ text: 'legacy' })
    markQuickCaptureProcessed(c.id, true)
    expect(listInbox({ state: 'accepted' }).map((i) => i.id)).toEqual([c.id])
    expect(row(c.id).triageState).toBe(0)
  })

  it('a legacy processed=false on an accepted row leaves the inbox state accepted', () => {
    const c = createQuickCapture({ text: 'x' })
    acceptCapture(c.id, { destination: 'note' })
    markQuickCaptureProcessed(c.id, false)
    expect(row(c.id)).toMatchObject({ triageState: 1, processed: false })
    expect(listInbox({ state: 'accepted' }).map((i) => i.id)).toEqual([c.id])
  })
})

describe('sync compatibility with older devices', () => {
  it('a NULL triage_state reads as new', () => {
    const c = createQuickCapture({ text: 'null state' })
    db.$client.exec(`UPDATE quick_captures SET triage_state = NULL WHERE id = ${c.id}`)
    expect(listInbox({ state: 'new', today: TODAY }).map((i) => i.id)).toEqual([c.id])
  })

  it('merging OLD-shaped rows (no triage columns) into this db passes as a whole', async () => {
    const old = (text: string, at: string) => ({ id: 0, text, processed: 0, created_at: at })
    const rows = [
      { ...old('from old device 1', '2026-01-01T00:00:00.001Z'), id: 501 },
      { ...old('from old device 2', '2026-01-01T00:00:00.002Z'), id: 502 },
    ]
    const result = await mergeBackup({
      version: 1,
      exportedAt: '2026-01-02T00:00:00.000Z',
      tables: { quick_captures: rows },
    })
    expect(result.inserted).toBe(2)
    const items = listInbox({ state: 'new', today: TODAY })
    expect(items.map((i) => i.text).sort()).toEqual(['from old device 1', 'from old device 2'])
  })
})
