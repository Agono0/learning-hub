/**
 * The outbound diagnostics readout: the classifier's verdicts are the ones the fetch enforces, so a
 * loopback or private address is refused, a public one is not, and a scheme or credential problem
 * is named rather than passing quietly.
 */
import { describe, expect, it } from 'vitest'
import { outboundPolicy } from '../src/server/handlers/diagnostics/outbound/route'

const policy = outboundPolicy()
const verdictFor = (address: string) =>
  policy.addresses.find((row) => row.address === address)?.verdict
const urlFor = (url: string) => policy.urls.find((row) => row.url === url)

describe('outbound policy', () => {
  it('refuses loopback, private and link-local addresses', () => {
    expect(verdictFor('127.0.0.1')).toBe('loopback')
    expect(verdictFor('::1')).toBe('loopback')
    expect(verdictFor('10.1.2.3')).not.toBeNull()
    expect(verdictFor('192.168.0.5')).not.toBeNull()
    expect(verdictFor('169.254.1.1')).not.toBeNull()
    expect(verdictFor('fe80::1')).not.toBeNull()
  })

  it('allows a public address', () => {
    expect(verdictFor('8.8.8.8')).toBeNull()
    expect(verdictFor('2606:4700:4700::1111')).toBeNull()
  })

  it('refuses a non-http scheme and credentials in the URL', () => {
    expect(urlFor('file:///etc/passwd')?.ok).toBe(false)
    expect(urlFor('file:///etc/passwd')?.reason).toContain('scheme')
    expect(urlFor('https://user:pass@example.com/')?.ok).toBe(false)
    expect(urlFor('https://example.com/')?.ok).toBe(true)
  })

  it('states the rules the fetch enforces, including that redirects are not followed', () => {
    expect(policy.rules.join(' ')).toContain('Redirects are never followed')
    expect(policy.rules.join(' ')).toContain('no fallback to the global fetch')
  })
})
