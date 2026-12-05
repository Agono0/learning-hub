import { describe, expect, it } from 'vitest'
import {
  MAX_EMAIL_LENGTH,
  MAX_URL_LENGTH,
  checkLinkValue,
  linkHref,
  linkWarningMessage,
  type LinkWarning,
} from '../src/databases/link-values'

describe('URL cells (DBS-016.1)', () => {
  it('accepts http and https addresses as links to the same address', () => {
    expect(checkLinkValue('url', 'https://example.com/a?b=1')).toEqual({
      status: 'link',
      kind: 'url',
      value: 'https://example.com/a?b=1',
      href: 'https://example.com/a?b=1',
    })
    expect(linkHref('url', 'http://example.org')).toBe('http://example.org/')
  })

  it('trims outer spaces before checking, and keeps the trimmed value', () => {
    const check = checkLinkValue('url', '  https://example.com  ')
    expect(check).toMatchObject({ status: 'link', value: 'https://example.com' })
  })

  it('treats an empty or whitespace-only value as empty, not as a warning', () => {
    expect(checkLinkValue('url', '')).toEqual({ status: 'empty' })
    expect(checkLinkValue('url', ' \t ')).toEqual({ status: 'empty' })
    expect(checkLinkValue('url', null)).toMatchObject({ status: 'text' })
    expect(linkHref('url', '')).toBeNull()
  })

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    ' javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'blob:https://example.com/x',
    'mailto:someone@example.com',
    'tel:+15551234567',
  ])('refuses the unsafe or non-web scheme in %j as a link', (raw) => {
    const check = checkLinkValue('url', raw)
    expect(check.status).toBe('text')
    expect(check).toMatchObject({ warning: 'unsafe_scheme' })
    expect(linkHref('url', raw)).toBeNull()
  })

  it('keeps a bare host without a scheme as text with a warning, and adds no target', () => {
    expect(checkLinkValue('url', 'example.com')).toEqual({
      status: 'text',
      kind: 'url',
      value: 'example.com',
      warning: 'invalid_url',
    })
    expect(linkHref('url', 'example.com')).toBeNull()
  })

  it.each([
    'https://',
    'https://exa mple.com',
    'https://example.com/a\nb',
    'https://user:secret@example.com',
    'not a url at all',
  ])('keeps %j as text with an invalid-address warning', (raw) => {
    expect(checkLinkValue('url', raw)).toMatchObject({ status: 'text', warning: 'invalid_url' })
    expect(linkHref('url', raw)).toBeNull()
  })

  it('keeps an over-long address as text with the length warning', () => {
    const raw = `https://example.com/${'a'.repeat(MAX_URL_LENGTH)}`
    expect(checkLinkValue('url', raw)).toMatchObject({ status: 'text', warning: 'too_long' })
    const atLimit = `https://example.com/${'a'.repeat(MAX_URL_LENGTH - 'https://example.com/'.length)}`
    expect(atLimit.length).toBe(MAX_URL_LENGTH)
    expect(checkLinkValue('url', atLimit).status).toBe('link')
  })

  it('never returns a non-web target, whatever the input', () => {
    const inputs = ['https://a.b', 'HTTP://A.B/', 'ftp://a.b', 'x:y', '//a.b', '\u0000https://a.b']
    for (const raw of inputs) {
      const href = linkHref('url', raw)
      if (href !== null)
        expect(href.startsWith('http://') || href.startsWith('https://')).toBe(true)
    }
  })
})

describe('email cells (DBS-016.2)', () => {
  it('accepts a plain address and makes a mailto target from it', () => {
    expect(checkLinkValue('email', 'ana.lee+work@mail.example.co.uk')).toEqual({
      status: 'link',
      kind: 'email',
      value: 'ana.lee+work@mail.example.co.uk',
      href: 'mailto:ana.lee+work@mail.example.co.uk',
    })
  })

  it('treats an empty value as empty', () => {
    expect(checkLinkValue('email', '   ')).toEqual({ status: 'empty' })
  })

  it.each([
    'no-at-sign',
    '@example.com',
    'a@@example.com',
    'a@example',
    'a@example.',
    'a@.example.com',
    'a@-example.com',
    'a@example.c',
    'a@example.c0m',
    '.a@example.com',
    'a.@example.com',
    'a..b@example.com',
    'a b@example.com',
    'a?subject=x@example.com',
    'a&b@example.com',
    'a=b@example.com',
    'a%41@example.com',
    'mailto:a@example.com',
    'a@exa_mple.com',
    'ahmed@مثال.com',
  ])('keeps %j as text with an invalid-email warning and no target', (raw) => {
    expect(checkLinkValue('email', raw)).toMatchObject({ status: 'text', warning: 'invalid_email' })
    expect(linkHref('email', raw)).toBeNull()
  })

  it('keeps an over-long address as text with the length warning', () => {
    const local = 'a'.repeat(64)
    const domain = `${'b'.repeat(60)}.${'c'.repeat(60)}.${'d'.repeat(60)}.example.com`
    const raw = `${local}@${domain}`
    expect(raw.length).toBeGreaterThan(MAX_EMAIL_LENGTH)
    expect(checkLinkValue('email', raw)).toMatchObject({ status: 'text', warning: 'too_long' })
  })

  it('never produces a target that is not a mailto link', () => {
    const inputs = ['https://example.com', 'a@b.co', 'javascript:a@b.co', 'a@b.co?bcc=x@y.zz']
    for (const raw of inputs) {
      const href = linkHref('email', raw)
      if (href !== null) expect(href.startsWith('mailto:')).toBe(true)
    }
  })
})

describe('warning messages', () => {
  const warnings: LinkWarning[] = ['unsafe_scheme', 'invalid_url', 'invalid_email', 'too_long']

  it('has a non-empty English and Arabic message for every warning', () => {
    for (const warning of warnings) {
      expect(linkWarningMessage(warning, 'en').trim().length).toBeGreaterThan(0)
      expect(linkWarningMessage(warning, 'ar').trim().length).toBeGreaterThan(0)
    }
  })

  it('writes the Arabic messages in Arabic script, not in English', () => {
    for (const warning of warnings) {
      expect(linkWarningMessage(warning, 'ar')).toMatch(/[؀-ۿ]/)
      expect(linkWarningMessage(warning, 'en')).not.toMatch(/[؀-ۿ]/)
    }
  })

  it('does not echo a refused value back in the message', () => {
    for (const warning of warnings) {
      expect(linkWarningMessage(warning, 'en')).not.toContain('javascript')
      expect(linkWarningMessage(warning, 'en')).not.toContain('@')
    }
  })
})
