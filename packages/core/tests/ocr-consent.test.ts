import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SERVER_CONSENT,
  checkServerRun,
  consentRecord,
  expireWithRun,
  grantConsent,
  pagesToDeleteOnDisable,
  permitsTraining,
  recognitionPath,
} from '../src/ocr/consent'

const consent = grantConsent({
  documentId: 'doc-1',
  pages: ['p1', 'p2'],
  purpose: 'Recognize two pages on a server, because this device has no Arabic model.',
  retentionDays: 0,
  nowMs: 1000,
})

describe('TLR-007 page images stay on the device', () => {
  it('rule 2: a device either has a local model for the language or it does not', () => {
    expect(recognitionPath(true)).toBe('local')
    expect(recognitionPath(false)).toBe('unavailable')
  })

  it('rule 3: no server consent exists until the user gives one', () => {
    expect(DEFAULT_SERVER_CONSENT).toBeNull()
    expect(checkServerRun({ documentId: 'doc-1', pages: ['p1'], consent: null, nowMs: 0 })).toEqual(
      { ok: false, reason: 'consent-missing' },
    )
  })

  it('rule 3: a consent names its pages, purpose and retention, and refuses to exist without them', () => {
    expect(() =>
      grantConsent({ documentId: 'd', pages: [], purpose: 'x', retentionDays: 0, nowMs: 0 }),
    ).toThrow()
    expect(() =>
      grantConsent({ documentId: 'd', pages: ['p'], purpose: '  ', retentionDays: 0, nowMs: 0 }),
    ).toThrow()
    expect(() =>
      grantConsent({ documentId: 'd', pages: ['p'], purpose: 'x', retentionDays: -1, nowMs: 0 }),
    ).toThrow()
    expect(consent.purpose).toContain('no Arabic model')
    expect(consent.retentionDays).toBe(0)
  })

  it('rule 3: a server run passes only for the pages and the document it was given for', () => {
    expect(checkServerRun({ documentId: 'doc-1', pages: ['p1'], consent, nowMs: 2000 })).toEqual({
      ok: true,
    })
    expect(checkServerRun({ documentId: 'doc-2', pages: ['p1'], consent, nowMs: 2000 })).toEqual({
      ok: false,
      reason: 'consent-other-document',
    })
    expect(checkServerRun({ documentId: 'doc-1', pages: ['p3'], consent, nowMs: 2000 })).toEqual({
      ok: false,
      reason: 'consent-other-pages',
    })
  })

  it('rule 4: the consent ends with the run', () => {
    const ended = expireWithRun(consent, 9000)
    expect(ended.expiresAtMs).toBe(9000)
    expect(
      checkServerRun({ documentId: 'doc-1', pages: ['p1'], consent: ended, nowMs: 8999 }),
    ).toEqual({
      ok: true,
    })
    expect(
      checkServerRun({ documentId: 'doc-1', pages: ['p1'], consent: ended, nowMs: 9000 }),
    ).toEqual({
      ok: false,
      reason: 'consent-expired',
    })
  })

  it('rule 5: the run row keeps what the run was sent under', () => {
    const record = consentRecord(consent)
    expect(record.pages).toEqual(['p1', 'p2'])
    record.pages.push('p3')
    expect(consent.pages).toEqual(['p1', 'p2'])
    expect(record.grantedAtMs).toBe(1000)
  })

  it('rule 7: turning the option off names every held page, once each', () => {
    expect(
      pagesToDeleteOnDisable([{ pages: ['p1', 'p2'] }, { pages: ['p2', 'p3'] }, { pages: [] }]),
    ).toEqual(['p1', 'p2', 'p3'])
  })

  it('rule 6: no run permits training on its page images', () => {
    expect(permitsTraining(consent)).toBe(false)
  })
})
