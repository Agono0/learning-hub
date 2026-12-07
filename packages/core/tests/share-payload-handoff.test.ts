/** CAP-9: the one payload builder both arrival paths use, and the oversize wording. */
import { describe, expect, it } from 'vitest'
import {
  SHARE_MAX_BYTES,
  buildSharePayload,
  formatShareBytes,
  isHandoffId,
  oversizeMessage,
  shareToItem,
} from '../src/capture/share-payload'

describe('buildSharePayload', () => {
  it('builds the same item from the address and from a handoff', () => {
    const fromAddress = shareToItem(
      buildSharePayload(new URLSearchParams('file=a.pdf&mime=application/pdf&bytes=10')),
    )
    const fromHandoff = shareToItem(
      buildSharePayload(new URLSearchParams('handoff=x'), {
        id: 'x',
        owner: 'owner-token',
        title: null,
        text: null,
        url: null,
        fileName: 'a.pdf',
        mimeType: 'application/pdf',
        byteSize: 10,
        sourceApp: null,
      }),
    )
    expect(fromHandoff).toEqual(fromAddress)
  })

  it('ignores a non-numeric byte count', () => {
    expect(buildSharePayload(new URLSearchParams('bytes=abc')).byteSize).toBeNull()
  })
})

describe('handoff helpers', () => {
  it('accepts only ids the route minted', () => {
    expect(isHandoffId('a'.repeat(32))).toBe(true)
    expect(isHandoffId('../x')).toBe(false)
    expect(isHandoffId(null)).toBe(false)
  })
  it('names the 25 MB limit', () => {
    expect(SHARE_MAX_BYTES).toBe(25 * 1024 * 1024)
    expect(oversizeMessage((k, p) => (k.endsWith('oversize') ? `${p?.limit} MB` : k))).toContain(
      '25 MB',
    )
  })
  it('formats sizes', () => {
    const t = (k: string, p?: Record<string, string | number>) =>
      `${p?.value} ${k.split('.').pop()!.toUpperCase()}`
    expect(formatShareBytes(t, 12)).toBe('12 B')
    expect(formatShareBytes(t, 2048)).toBe('2 KB')
    expect(formatShareBytes(t, 3 * 1024 * 1024)).toBe('3.0 MB')
  })
})
