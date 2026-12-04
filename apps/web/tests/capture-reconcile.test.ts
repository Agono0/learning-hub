import { describe, expect, it } from 'vitest'
import {
  isLongGap,
  queuedFromOutbox,
  reconcile,
  reconcileLine,
  summarizeDrain,
  RECONCILE_GAP_MS,
} from '@learning-hub/core/capture'
import { createTranslator } from '@learning-hub/core/i18n'

const en = createTranslator('en').t
const ar = createTranslator('ar').t
const arArabicDigits = createTranslator('ar', undefined, { numerals: 'arab' }).t

const row = (clientId: string, body: unknown, queuedAt: number) => ({ clientId, body, queuedAt })

describe('CAP-6 reconcile on reconnect', () => {
  it('treats only a gap over an hour as long', () => {
    expect(isLongGap(null, 10)).toBe(false)
    expect(isLongGap(0, RECONCILE_GAP_MS)).toBe(false)
    expect(isLongGap(0, RECONCILE_GAP_MS + 1)).toBe(true)
  })

  it('marks a deleted destination and sends it to the inbox through reconcile', () => {
    const q = queuedFromOutbox(
      [row('a', { text: 'x', destinationId: 'bio/unit 1' }, 1), row('b', { text: 'y' }, 2)],
      () => false,
    )
    expect(q[0]).toMatchObject({ destinationExists: false, destinationId: 'bio/unit 1' })
    expect(q[1]).toMatchObject({ destinationExists: true, destinationId: 'inbox' })
    const r = reconcile(q)
    expect(r.skipped).toEqual(['a:inbox'])
    expect(r.counts.sent).toBe(2)
  })

  it('flags a same-link repeat inside ten minutes, not one after', () => {
    const q = queuedFromOutbox(
      [
        row('a', { text: 't', sourceUrl: 'https://e.com/p' }, 0),
        row('b', { text: 't', sourceUrl: 'HTTPS://e.com/p' }, 60_000),
        row('c', { text: 't', sourceUrl: 'https://e.com/p' }, 11 * 60_000),
      ],
      () => true,
    )
    expect(q.map((i) => i.duplicateOf)).toEqual([null, 'a', null])
  })

  it('counts: merged leave sent, and the line reads in order', () => {
    const plan = reconcile(
      queuedFromOutbox([row('a', { text: 'same' }, 0), row('b', { text: 'same' }, 1)], () => true),
    )
    const s = summarizeDrain({ sent: 13, retry: 2, failed: 1 }, plan, 'too_large')
    expect(s).toEqual({ sent: 12, waiting: 2, failed: 1, failedReason: 'too_large', merged: 1 })
    expect(reconcileLine(s, en)).toBe('12 sent, 2 waiting, 1 failed (too large), 1 merged')
    expect(
      reconcileLine({ sent: 3, waiting: 0, failed: 0, failedReason: null, merged: 0 }, en),
    ).toBe('3 sent, 0 waiting, 0 failed, 0 merged')
  })

  it('says a failure without a known reason is rejected, and reads in Arabic', () => {
    expect(
      reconcileLine({ sent: 1, waiting: 0, failed: 1, failedReason: null, merged: 0 }, en),
    ).toContain('1 failed (rejected)')
    const line = reconcileLine(
      { sent: 12, waiting: 2, failed: 0, failedReason: null, merged: 0 },
      ar,
    )
    expect(line).toContain('ينتظر')
    // The digits follow the translator's numeral preference: none writes Latin, 'arab' writes Arabic.
    expect(line).toContain('12')
    expect(
      reconcileLine(
        { sent: 12, waiting: 2, failed: 0, failedReason: null, merged: 0 },
        arArabicDigits,
      ),
    ).toContain('١٢')
  })
})
