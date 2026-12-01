/** Spec 26 DISC-006, DISC-007, DISC-008, DISC-037, DISC-038: the DNS wire codec. */
import { describe, expect, it } from 'vitest'

import {
  DnsFormatError,
  buildQuery,
  buildResponse,
  decodeDnsMessage,
  encodeDnsMessage,
  nameOctets,
  questionMatchesType,
} from '../src/discovery/wire'
import type { DnsResourceRecord } from '../src/discovery/wire'

const srv: DnsResourceRecord = {
  name: 'Kitchen._learninghub-sync._tcp.local.',
  ttl: 120,
  flush: true,
  data: { type: 'SRV', priority: 0, weight: 0, port: 41_237, target: 'kitchen.local.' },
}

describe('discovery wire codec', () => {
  it('round-trips questions, answers, additionals and the QU bit', () => {
    const bytes = encodeDnsMessage({
      id: 7,
      response: false,
      authoritative: false,
      questions: [
        { name: '_learninghub-sync._tcp.local.', type: 12, unicastResponse: true },
        { name: '_learninghub-sync._tcp.local.', type: 255 },
      ],
      answers: [],
      authorities: [],
      additionals: [],
    })
    const decoded = decodeDnsMessage(bytes)
    expect(decoded.id).toBe(7)
    expect(decoded.response).toBe(false)
    expect(decoded.questions).toHaveLength(2)
    expect(decoded.questions[0]?.unicastResponse).toBe(true)
    expect(decoded.questions[1]?.unicastResponse).toBe(false)
  })

  it('round-trips SRV, TXT, PTR, A and AAAA records with their cache-flush bit', () => {
    const records: DnsResourceRecord[] = [
      srv,
      {
        name: 'Kitchen._learninghub-sync._tcp.local.',
        ttl: 4500,
        flush: true,
        data: { type: 'TXT', entries: ['v=1', 'caps=lan', 'did=abcdef0123456789'] },
      },
      {
        name: '_learninghub-sync._tcp.local.',
        ttl: 4500,
        data: { type: 'PTR', target: 'Kitchen._learninghub-sync._tcp.local.' },
      },
      {
        name: 'kitchen.local.',
        ttl: 120,
        flush: true,
        data: { type: 'A', address: '192.168.1.42' },
      },
      { name: 'kitchen.local.', ttl: 120, flush: true, data: { type: 'AAAA', address: 'fe80::1' } },
    ]
    const decoded = decodeDnsMessage(buildResponse({ answers: records }))
    expect(decoded.response).toBe(true)
    expect(decoded.answers).toHaveLength(5)
    expect(decoded.answers[0]?.data).toEqual({
      type: 'SRV',
      priority: 0,
      weight: 0,
      port: 41_237,
      target: 'kitchen.local.',
    })
    expect(decoded.answers[0]?.flush).toBe(true)
    expect(decoded.answers[1]?.data).toEqual({
      type: 'TXT',
      entries: ['v=1', 'caps=lan', 'did=abcdef0123456789'],
    })
    expect(decoded.answers[2]?.data).toEqual({
      type: 'PTR',
      target: 'Kitchen._learninghub-sync._tcp.local.',
    })
    expect(decoded.answers[3]?.data).toEqual({ type: 'A', address: '192.168.1.42' })
    expect(decoded.answers[4]?.data).toEqual({ type: 'AAAA', address: 'fe80:0:0:0:0:0:0:1' })
  })

  it('decodes compressed names and refuses a pointer loop', () => {
    // A message whose answer name points at itself: the decoder must refuse, not spin.
    const message = new Uint8Array([
      0, 0, 0x84, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0xc0, 0x0c, 0, 12, 0, 1, 0, 0, 0, 120, 0, 2, 0xc0,
      0x0c,
    ])
    expect(() => decodeDnsMessage(message)).toThrow(DnsFormatError)
  })

  it('refuses a label over 63 octets instead of truncating it', () => {
    const longLabel = 'a'.repeat(64)
    expect(() =>
      buildQuery({ questions: [{ name: `${longLabel}._learninghub-sync._tcp.local.`, type: 12 }] }),
    ).toThrow(DnsFormatError)
  })

  it('measures name octets without the length prefixes', () => {
    expect(nameOctets('Kitchen._learninghub-sync._tcp.local.')).toBe(33)
  })

  it('matches ANY questions against every record type', () => {
    expect(questionMatchesType({ name: 'x', type: 255 }, 33)).toBe(true)
    expect(questionMatchesType({ name: 'x', type: 12 }, 33)).toBe(false)
  })

  it('encodes a goodbye as TTL 0 and keeps it distinguishable from a live answer', () => {
    const decoded = decodeDnsMessage(buildResponse({ answers: [{ ...srv, ttl: 0 }] }))
    expect(decoded.answers[0]?.ttl).toBe(0)
  })
})
