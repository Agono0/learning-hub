import { describe, expect, it } from 'vitest'
import {
  SCRUB_BASE64_MIN_LENGTH,
  SUPPORT_LOG_FIELDS,
  SUPPORT_LOG_SAMPLE_SIZE,
  reviewSupportLogSample,
  scrubSupportLogLine,
  supportLogLine,
} from '../src/logging/scrub'

const base = {
  route: '/api/vault/items',
  status: 200,
  duration: 12.6,
  principalId: 'p1',
  requestId: 'r1',
  envelopeVersion: 3,
  errorCode: 'ok',
}

describe('support log line', () => {
  it('keeps the seven allowed fields and rounds the numbers', () => {
    const line = supportLogLine(base)
    expect(Object.keys(line).sort()).toEqual([...SUPPORT_LOG_FIELDS].sort())
    expect(line.duration).toBe(13)
    expect(line.status).toBe(200)
  })

  it('drops a value that looks like base64 above forty characters', () => {
    expect(SCRUB_BASE64_MIN_LENGTH).toBe(40)
    const long = 'A'.repeat(48)
    const scrubbed = scrubSupportLogLine({ ...base, requestId: long })
    expect(scrubbed.dropped).toEqual(['requestId'])
    expect(scrubbed.line.requestId).toBeUndefined()
    expect(scrubbed.line.route).toBe(base.route)
  })

  it('keeps a short value', () => {
    const scrubbed = scrubSupportLogLine({ ...base, requestId: 'abc' })
    expect(scrubbed.dropped).toEqual([])
    expect(scrubbed.line.requestId).toBe('abc')
  })
})

describe('quarterly review', () => {
  it('samples two hundred lines and passes on clean ones', () => {
    expect(SUPPORT_LOG_SAMPLE_SIZE).toBe(200)
    const clean = reviewSupportLogSample([supportLogLine(base), supportLogLine(base)])
    expect(clean.sampled).toBe(2)
    expect(clean.passes).toBe(true)
    expect(clean.findings).toEqual([])
  })

  it('reports a field outside the list and a base64 value', () => {
    const dirty = reviewSupportLogSample([
      { ...base, body: 'x' } as unknown as typeof base,
      { ...base, requestId: 'B'.repeat(50) },
    ])
    expect(dirty.passes).toBe(false)
    expect(dirty.findings.some((f) => f.includes('body'))).toBe(true)
    expect(dirty.findings.some((f) => f.includes('base64'))).toBe(true)
  })

  it('caps the sample at two hundred lines', () => {
    const many = Array.from({ length: 250 }, () => supportLogLine(base))
    expect(reviewSupportLogSample(many).sampled).toBe(SUPPORT_LOG_SAMPLE_SIZE)
  })
})
