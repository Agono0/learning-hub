import { describe, expect, it } from 'vitest'

import { checkHostUrl, classifyIp, type HostPolicyOptions } from '../src/share-channels/host-policy'

const ok = (u: string, opts?: HostPolicyOptions) => checkHostUrl(u, opts).ok
const reason = (u: string, opts?: HostPolicyOptions) => {
  const v = checkHostUrl(u, opts)
  return v.ok ? null : v.reason
}

describe('checkHostUrl (string-level host policy)', () => {
  it('accepts https public hosts, with ports and paths', () => {
    expect(ok('https://hub.example.com')).toBe(true)
    expect(ok('https://hub.example.com:8443/base')).toBe(true)
    expect(ok('https://203.0.113.9')).toBe(false) // documentation range is reserved
    expect(ok('https://8.8.8.8')).toBe(true)
    expect(ok('https://[2606:4700:4700::1111]')).toBe(true)
  })

  it('refuses plain http for public hosts', () => {
    expect(reason('http://hub.example.com')).toMatch(/https is required/)
    expect(ok('http://hub.example.com', { allowHttpLoopback: true })).toBe(false)
  })

  it.each([
    'ftp://hub.example.com',
    'file:///etc/passwd',
    'javascript:alert(1)',
    'data:text/plain,hi',
    'not a url',
    '',
  ])('refuses non-http(s) or invalid input: %s', (u) => {
    expect(ok(u)).toBe(false)
  })

  it('refuses credentials in the URL', () => {
    expect(reason('https://user:pw@hub.example.com')).toMatch(/credentials/)
    expect(reason('https://user@hub.example.com')).toMatch(/credentials/)
  })

  it.each([
    ['http://127.0.0.1:5432', 'loopback'],
    ['https://127.8.9.10', 'loopback'],
    ['https://[::1]', 'loopback'],
    ['https://localhost', 'loopback'],
    ['https://LOCALHOST.', 'loopback'],
    ['https://app.localhost', 'loopback'],
    ['https://0.0.0.0', 'unspecified'],
    ['https://[::]', 'unspecified'],
    ['https://10.1.2.3', 'private'],
    ['https://172.16.0.1', 'private'],
    ['https://172.31.255.255', 'private'],
    ['https://192.168.1.1', 'private'],
    ['https://169.254.169.254', 'link-local'],
    ['https://100.64.0.1', 'shared-address-space'],
    ['https://224.0.0.1', 'multicast-or-reserved'],
    ['https://[fd00::1]', 'private'],
    ['https://[fe80::1]', 'link-local'],
    ['https://[ff02::1]', 'multicast-or-reserved'],
  ])('refuses %s (%s)', (u, why) => {
    expect(reason(u)).toContain(why)
  })

  it('folds odd IPv4 spellings before checking', () => {
    for (const u of [
      'https://2130706433', // decimal 127.0.0.1
      'https://0x7f000001',
      'https://0x7f.1',
      'https://127.1',
      'https://017700000001',
      'https://2852039166', // 169.254.169.254
      'https://0xa9fea9fe',
    ]) {
      expect(ok(u), u).toBe(false)
    }
  })

  it('refuses IPv4-mapped and embedded IPv6 forms of private ranges', () => {
    for (const u of [
      'https://[::ffff:127.0.0.1]',
      'https://[::ffff:7f00:1]',
      'https://[::ffff:a9fe:a9fe]',
      'https://[::ffff:10.0.0.1]',
      'https://[::127.0.0.1]',
      'https://[64:ff9b::7f00:1]',
      'https://[2002:7f00:1::]',
    ]) {
      expect(ok(u), u).toBe(false)
    }
  })

  it('refuses single-label and internal names', () => {
    expect(reason('https://intranet')).toMatch(/single-label/)
    expect(reason('https://printer.local')).toMatch(/internal/)
    expect(reason('https://db.internal')).toMatch(/internal/)
    expect(reason('https://router.home.arpa')).toMatch(/internal/)
  })

  it('allowHttpLoopback opens loopback only, never LAN or private ranges', () => {
    const dev = { allowHttpLoopback: true }
    expect(ok('http://127.0.0.1:4173', dev)).toBe(true)
    expect(ok('http://localhost:4173', dev)).toBe(true)
    expect(ok('http://[::1]:4173', dev)).toBe(true)
    expect(ok('https://localhost', dev)).toBe(true)
    expect(ok('http://192.168.1.5:4173', dev)).toBe(false)
    expect(ok('http://10.0.0.2', dev)).toBe(false)
    expect(ok('http://169.254.169.254', dev)).toBe(false)
    expect(ok('http://intranet', dev)).toBe(false)
    expect(ok('http://user:pw@127.0.0.1', dev)).toBe(false)
  })

  it('does not resolve names: a public name that points inward still passes (documented gap)', () => {
    // This is the known limit of a string policy. Connect-time checks live in the runtime.
    expect(ok('https://rebind.attacker.example')).toBe(true)
  })

  it('allowPairedLan admits https LAN destinations for a paired session only', () => {
    const lan = { allowPairedLan: true }
    expect(ok('https://192.168.1.20:5317', lan)).toBe(true)
    expect(ok('https://10.0.0.8:5317', lan)).toBe(true)
    expect(ok('https://172.16.0.2:5317', lan)).toBe(true)
    expect(ok('https://169.254.1.1:5317', lan)).toBe(true)
    expect(ok('https://[fd00::1]:5317', lan)).toBe(true)
    expect(ok('https://[fe80::1]:5317', lan)).toBe(true)
    expect(ok('https://desk-mac.local:5317', lan)).toBe(true)
  })

  it('allowPairedLan still requires TLS and keeps every other refusal', () => {
    const lan = { allowPairedLan: true }
    // TLS comes from the pairing exchange: there is no plain-http LAN path (LSYN-001 rule 3).
    expect(reason('http://192.168.1.20:5317', lan)).toMatch(/https is required/)
    expect(reason('http://desk-mac.local', lan)).toMatch(/https is required/)
    // Loopback stays behind its own dev gate.
    expect(reason('https://127.0.0.1:5317', lan)).toMatch(/loopback/)
    // Other internal suffixes, single-label names, reserved ranges and credentials stay refused.
    expect(reason('https://printer.lan', lan)).toMatch(/internal/)
    expect(reason('https://router.home.arpa', lan)).toMatch(/internal/)
    expect(reason('https://intranet', lan)).toMatch(/single-label/)
    expect(reason('https://[::ffff:192.168.1.2]', lan)).toBe(null) // embedded v4 private, admitted
    expect(reason('https://user:pw@192.168.1.20', lan)).toMatch(/credentials/)
    expect(reason('https://[2001:db8::1]', lan)).toMatch(/reserved/)
  })

  it('allowPairedLan does not open loopback, and loopback does not open LAN', () => {
    expect(ok('https://192.168.1.20', { allowHttpLoopback: true })).toBe(false)
    expect(ok('https://127.0.0.1', { allowPairedLan: true })).toBe(false)
    expect(ok('http://127.0.0.1:4173', { allowHttpLoopback: true, allowPairedLan: true })).toBe(
      true,
    )
  })
})

describe('classifyIp', () => {
  it('returns null for public unicast and not-an-ip for names', () => {
    expect(classifyIp('8.8.8.8')).toBeNull()
    expect(classifyIp('[2606:4700:4700::1111]')).toBeNull()
    expect(classifyIp('example.com')).toBe('not-an-ip')
    expect(classifyIp('127.0.0.1')).toBe('loopback')
  })
})
