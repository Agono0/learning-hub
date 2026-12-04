import { describe, expect, it } from 'vitest'
import {
  assessLink,
  classifyScan,
  isValidEan13,
  isValidIsbn10,
  scanToCapture,
} from '../src/capture'

describe('assessLink', () => {
  it('shows the host and is clean for a plain https link', () => {
    expect(assessLink('https://Example.com/path')).toEqual({
      host: 'example.com',
      warnings: [],
      clean: true,
    })
  })
  it('warns on shorteners, punycode, ip hosts, http, credentials and ports', () => {
    expect(assessLink('https://bit.ly/abc')?.warnings).toContain('shortener')
    expect(assessLink('https://xn--pple-43d.com/')?.warnings).toContain('punycode')
    expect(assessLink('http://192.168.1.5:8080/x')?.warnings).toEqual(
      expect.arrayContaining(['ip_host', 'insecure_http', 'non_default_port']),
    )
    expect(assessLink('https://user:pw@example.com/')?.warnings).toContain('credentials_in_url')
  })
  it('returns null for non-web text', () => {
    expect(assessLink('hello')).toBeNull()
    expect(assessLink('mailto:a@b.c')).toBeNull()
  })
})

describe('barcode check digits', () => {
  it('validates ISBN-10 and EAN-13', () => {
    expect(isValidIsbn10('0306406152')).toBe(true)
    expect(isValidIsbn10('0306406153')).toBe(false)
    expect(isValidEan13('9780306406157')).toBe(true)
    expect(isValidEan13('9780306406158')).toBe(false)
  })
})

describe('classifyScan', () => {
  it('blocks dangerous schemes', () => {
    expect(classifyScan('javascript:alert(1)').kind).toBe('blocked')
    expect(classifyScan('DATA:text/html,<b>x</b>').kind).toBe('blocked')
    expect(scanToCapture(classifyScan('javascript:alert(1)'))).toBeNull()
  })
  it('detects urls, wifi, contacts, isbn and ean', () => {
    expect(classifyScan('https://a.com').kind).toBe('url')
    const wifi = classifyScan('WIFI:T:WPA;S:Home\\;Net;P:secret;;')
    expect(wifi.kind).toBe('wifi')
    expect(wifi.ssid).toBe('Home;Net')
    expect(wifi.raw).not.toContain('secret')
    expect(classifyScan('BEGIN:VCARD\nFN:A').kind).toBe('contact')
    expect(classifyScan('978-0-306-40615-7')).toMatchObject({ kind: 'isbn', code: '9780306406157' })
    expect(classifyScan('4006381333931')).toMatchObject({ kind: 'ean', code: '4006381333931' })
    expect(classifyScan('just words').kind).toBe('text')
  })
  it('builds a barcode note that keeps the code and takes a manual title', () => {
    const cap = scanToCapture(classifyScan('9780306406157'), '  Great book ')
    expect(cap).toEqual({
      text: 'Great book\nISBN 9780306406157',
      sourceUrl: null,
      sourceTitle: 'Great book',
      tags: ['scanned', 'barcode'],
    })
  })
})

describe('scan payload fixtures (CAP-14)', () => {
  it('blocks script schemes and saves nothing', () => {
    for (const raw of ['javascript:alert(1)', ' JavaScript:void(0)', 'data:text/html,x']) {
      const scan = classifyScan(raw)
      expect(scan.kind).toBe('blocked')
      expect(scanToCapture(scan)).toBeNull()
    }
  })
  it('keeps the network name of a wifi payload and drops the password', () => {
    const scan = classifyScan('WIFI:T:WPA;S:Cafe;P:secret123;;')
    expect(scan.kind).toBe('wifi')
    expect(scanToCapture(scan)?.text).toBe('Wi-Fi network: Cafe')
    expect(JSON.stringify(scanToCapture(scan))).not.toContain('secret123')
  })
})
