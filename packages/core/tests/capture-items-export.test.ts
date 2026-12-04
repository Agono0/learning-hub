import { describe, expect, it } from 'vitest'
import { buildItemsExport, type ExportableCapture } from '../src/capture/items-export'

const base = { sourceUrl: null, tags: [], createdAt: '2026-12-04T10:00:00.000Z' }
const items: ExportableCapture[] = [
  {
    ...base,
    id: 1,
    text: 'shared body',
    provenance: {
      surface: 'share',
      sourceApp: 'Safari',
      senderAddress: null,
      capturedAt: '2026-12-04T10:00:00.000Z',
    },
  },
  { ...base, id: 2, text: 'private body', privateContext: true, provenance: null },
  {
    ...base,
    id: 3,
    text: 'mail body',
    privateContext: false,
    provenance: {
      surface: 'mail',
      sourceApp: null,
      senderAddress: 'a@b.example',
      capturedAt: '2026-12-04T10:00:00.000Z',
    },
  },
]

describe('buildItemsExport', () => {
  it('leaves private items out by default and counts them', () => {
    const out = buildItemsExport(items)
    expect(out.records.map((r) => r.id)).toEqual([1, 3])
    expect(out.leftOutPrivate).toBe(1)
    expect(JSON.stringify(out)).not.toContain('private body')
  })

  it('carries them, marked, when the switch is on', () => {
    const out = buildItemsExport(items, true)
    expect(out.records.map((r) => r.id)).toEqual([1, 2, 3])
    expect(out.records[1]!.privateContext).toBe(true)
    expect(out.leftOutPrivate).toBe(0)
  })

  it('puts provenance in metadata and never in the body', () => {
    const [shared, mail] = buildItemsExport(items).records
    expect(shared!.text).toBe('shared body')
    expect(shared!.metadata).toMatchObject({ surface: 'share', source_app: 'Safari' })
    expect(mail!.metadata).toMatchObject({ sender: 'a@b.example' })
    expect(mail!.text).toBe('mail body')
  })
})
