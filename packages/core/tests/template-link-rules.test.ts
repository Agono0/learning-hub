/**
 * VTB-360: links that leave a template. Only https is offered, long query strings are refused,
 * a visible address that names another site is flagged, and confirmations are kept per template.
 */
import { describe, expect, it } from 'vitest'
import {
  checkTemplateLink,
  hasTemplateLinkConfirmation,
  linkTextMismatch,
  pruneTemplateLinkConfirmations,
  templateLinkConfirmationKey,
  TEMPLATE_LINK_MAX_QUERY,
} from '../src/template-runtime/link-rules'

describe('checkTemplateLink', () => {
  it('offers https addresses and returns the normalised form', () => {
    expect(checkTemplateLink('https://Example.com/a')).toEqual({
      ok: true,
      url: 'https://example.com/a',
    })
  })

  it('refuses every other scheme, including plain http', () => {
    expect(checkTemplateLink('http://example.com')).toEqual({ ok: false, reason: 'not-https' })
    expect(checkTemplateLink('javascript:alert(1)')).toEqual({ ok: false, reason: 'not-https' })
    expect(checkTemplateLink('data:text/html,hi')).toEqual({ ok: false, reason: 'not-https' })
  })

  it('refuses text that is not an address and addresses with credentials', () => {
    expect(checkTemplateLink('not a url')).toEqual({ ok: false, reason: 'invalid' })
    expect(checkTemplateLink('https://user:pass@example.com')).toEqual({
      ok: false,
      reason: 'invalid',
    })
  })

  it('refuses a query string over the limit and keeps one at the limit', () => {
    const at = 'a'.repeat(TEMPLATE_LINK_MAX_QUERY - 2)
    expect(checkTemplateLink(`https://example.com/?q=${at}`).ok).toBe(true)
    expect(checkTemplateLink(`https://example.com/?q=${at}a`)).toEqual({
      ok: false,
      reason: 'query-too-long',
    })
  })
})

describe('linkTextMismatch', () => {
  it('flags a visible address that points at another site', () => {
    expect(linkTextMismatch('bank.example.com', 'https://evil.test/login')).toBe(true)
    expect(linkTextMismatch('https://bank.example.com/', 'https://evil.test/')).toBe(true)
  })

  it('does not flag a matching site, with or without www', () => {
    expect(linkTextMismatch('www.example.com', 'https://example.com/a')).toBe(false)
    expect(linkTextMismatch('example.com/notes', 'https://www.example.com/x')).toBe(false)
  })

  it('does not flag text that is not an address', () => {
    expect(linkTextMismatch('Read the notes', 'https://evil.test/')).toBe(false)
  })

  it('counts an unreadable target as a mismatch', () => {
    expect(linkTextMismatch('example.com', 'not a url')).toBe(true)
  })
})

describe('template link confirmations', () => {
  it('keys a confirmation by template and address', () => {
    const key = templateLinkConfirmationKey('t1', 'https://example.com/a')
    expect(hasTemplateLinkConfirmation('t1', 'https://example.com/a', new Set([key]))).toBe(true)
    expect(hasTemplateLinkConfirmation('t2', 'https://example.com/a', new Set([key]))).toBe(false)
    expect(hasTemplateLinkConfirmation('t1', 'https://example.com/b', new Set([key]))).toBe(false)
  })

  it('prunes only this template, and only addresses it no longer uses', () => {
    const keepA = templateLinkConfirmationKey('t1', 'https://example.com/a')
    const oldB = templateLinkConfirmationKey('t1', 'https://example.com/b')
    const other = templateLinkConfirmationKey('t2', 'https://example.com/b')
    const next = pruneTemplateLinkConfirmations(
      't1',
      ['https://example.com/a'],
      new Set([keepA, oldB, other]),
    )
    expect([...next].sort()).toEqual([keepA, other].sort())
  })

  it('keeps stored entries it cannot read rather than dropping them silently', () => {
    const next = pruneTemplateLinkConfirmations('t1', [], new Set(['not json']))
    expect(next.has('not json')).toBe(true)
  })
})
