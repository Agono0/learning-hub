import { describe, expect, it } from 'vitest'
import { checkMediatorUrl } from '../src/device-discovery/mediator-url'

const refusal = (u: string) => {
  const r = checkMediatorUrl(u)
  return r.ok ? null : r.reason
}

describe('mediator url check', () => {
  it('allows loopback, LAN and public http(s) and normalises the base', () => {
    for (const u of [
      'http://localhost:3939',
      'http://127.0.0.1:3939/pairing/',
      'http://192.168.1.20:3939/pairing',
      'https://hub.example.com/api/v1/pairing',
      'http://[::1]:3939',
    ]) {
      expect(checkMediatorUrl(u).ok).toBe(true)
    }
    const r = checkMediatorUrl('http://192.168.1.20:3939/pairing//')
    expect(r.ok && r.base).toBe('http://192.168.1.20:3939/pairing')
  })

  it('refuses other schemes, credentials, query, fragment and odd paths', () => {
    expect(refusal('file:///etc/passwd')).toBe('scheme')
    expect(refusal('ftp://host/x')).toBe('scheme')
    expect(refusal('http://user:pw@host/pairing')).toBe('credentials')
    expect(refusal('http://host/pairing?x=1')).toBe('query_or_fragment')
    expect(refusal('http://host/pairing#a')).toBe('query_or_fragment')
    expect(refusal('http://host/pairing/%2e%2e/admin')).toBe('path')
    expect(refusal('not a url')).toBe('invalid_url')
  })

  it('refuses link-local and cloud metadata hosts in every literal form', () => {
    for (const u of [
      'http://169.254.169.254/latest/meta-data',
      'http://169.254.0.1',
      'http://[::ffff:169.254.169.254]',
      'http://[::ffff:a9fe:a9fe]',
      'http://[fe80::1]',
      'http://[fd00:ec2::254]',
      'http://metadata.google.internal/',
      'http://100.100.100.200/',
      'http://2852039166/',
    ]) {
      expect(refusal(u), u).toBe('blocked_host')
    }
  })
})
