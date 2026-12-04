import { describe, expect, it } from 'vitest'
import {
  creationProvenance,
  exportMetadata,
  exportRecord,
  provenanceLines,
  provenanceWritableAt,
} from '../src/capture/provenance'

describe('provenance (CAP-35)', () => {
  it('a share records the trimmed app, or null for the unknown app', () => {
    expect(creationProvenance({ surface: 'share', appName: ' Chrome ' })).toEqual({
      surface: 'share',
      sourceApp: 'Chrome',
      senderAddress: null,
    })
    expect(creationProvenance({ surface: 'share', appName: '  ' }).sourceApp).toBeNull()
    expect(creationProvenance({ surface: 'quick', appName: 'Chrome' }).sourceApp).toBeNull()
  })

  it('mail keeps the sender and no headers', () => {
    const p = creationProvenance({
      surface: 'mail',
      sender: 'a@b.co',
      headers: { received: 'x' },
    })
    expect(p).toEqual({ surface: 'mail', sourceApp: null, senderAddress: 'a@b.co' })
    expect(JSON.stringify(p)).not.toContain('received')
  })

  it('the properties lines say shared from, the unknown app, or the sender', () => {
    expect(provenanceLines({ surface: 'share', sourceApp: 'Chrome', senderAddress: null })).toEqual(
      [{ key: 'capture.provenance.sharedFrom', value: 'Chrome' }],
    )
    expect(provenanceLines({ surface: 'share', sourceApp: null, senderAddress: null })).toEqual([
      { key: 'capture.provenance.sharedFromUnknown', value: '' },
    ])
    expect(provenanceLines({ surface: 'mail', sourceApp: null, senderAddress: 'a@b.co' })).toEqual([
      { key: 'capture.provenance.mailFrom', value: 'a@b.co' },
    ])
    expect(provenanceLines({ surface: 'quick', sourceApp: null, senderAddress: null })).toEqual([])
    expect(provenanceLines(null)).toEqual([])
  })

  it('the export carries a metadata block and leaves the body alone', () => {
    const rec = exportRecord(
      { text: 'body only' },
      {
        surface: 'share',
        sourceApp: 'Chrome',
        senderAddress: null,
        capturedAt: '2026-12-04T10:00:00.000Z',
      },
    )
    expect(rec.text).toBe('body only')
    expect(rec.metadata).toEqual({
      surface: 'share',
      source_app: 'Chrome',
      sender: '',
      captured_at: String(Date.parse('2026-12-04T10:00:00.000Z')),
    })
    expect(exportRecord({ text: 't' }, null)).toEqual({ text: 't' })
    expect(
      exportMetadata({ surface: 's', sourceApp: 'a', senderAddress: 'x', capturedAt: 1 }).metadata
        .sender,
    ).toBe('x')
  })

  it('refuses a write after creation', () => {
    expect(provenanceWritableAt(false)).toBe(true)
    expect(provenanceWritableAt(true)).toBe(false)
  })
})
