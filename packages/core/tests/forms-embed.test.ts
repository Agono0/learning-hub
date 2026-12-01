/**
 * Who may frame a published form (EMB-001, spec 14.10): origin parsing, the
 * embeddable decision and the frame-ancestors value that is never `*`.
 */
import { describe, expect, it } from 'vitest'
import { embedDecision, frameAncestors, parseEmbedOrigin, parseEmbedOrigins } from '../src/forms'

describe('parsing an origin the owner typed', () => {
  it('keeps a plain HTTPS origin and a localhost one for testing', () => {
    expect(parseEmbedOrigin('https://school.example')).toBe('https://school.example')
    expect(parseEmbedOrigin('https://school.example/')).toBe('https://school.example')
    expect(parseEmbedOrigin('http://localhost:3000')).toBe('http://localhost:3000')
  })

  it('refuses a path, a wildcard, plain HTTP off localhost, and junk', () => {
    expect(parseEmbedOrigin('https://school.example/page')).toBeNull()
    expect(parseEmbedOrigin('*')).toBeNull()
    expect(parseEmbedOrigin('http://school.example')).toBeNull()
    expect(parseEmbedOrigin('ftp://school.example')).toBeNull()
    expect(parseEmbedOrigin('not a url')).toBeNull()
  })

  it('names the invalid lines instead of dropping them silently, and folds duplicates', () => {
    const { origins, invalid } = parseEmbedOrigins([
      'https://a.example',
      'https://a.example/',
      'https://b.example/path',
      '',
    ])
    expect(origins).toEqual(['https://a.example'])
    expect(invalid).toEqual(['https://b.example/path'])
  })
})

describe('the embeddable decision', () => {
  it('refuses a file-upload form before the list is even read', () => {
    expect(
      embedDecision({ mode: 'anyone', origins: ['https://a.example'], hasFileUpload: true }),
    ).toEqual({ embeddable: false, refusal: 'file_upload' })
  })

  it('reads an empty allow-list in the restricted mode as nobody may embed', () => {
    expect(embedDecision({ mode: 'restricted', origins: [], hasFileUpload: false })).toEqual({
      embeddable: false,
      refusal: 'empty_list',
    })
  })

  it('allows a listed restricted form and an anyone form', () => {
    expect(
      embedDecision({ mode: 'restricted', origins: ['https://a.example'], hasFileUpload: false }),
    ).toEqual({ embeddable: true, refusal: null })
    expect(embedDecision({ mode: 'anyone', origins: [], hasFileUpload: false })).toEqual({
      embeddable: true,
      refusal: null,
    })
  })
})

describe('the frame-ancestors value', () => {
  it('lists the platform origin plus the allowed ones, never a wildcard', () => {
    const value = frameAncestors({ mode: 'restricted', origins: ['https://a.example'] })
    expect(value).toBe("'self' https://a.example")
    expect(value).not.toContain('*')
  })

  it('says anyone as every secure origin, still never a wildcard', () => {
    const value = frameAncestors({ mode: 'anyone', origins: [] })
    expect(value).toBe("'self' https:")
    expect(value).not.toContain('*')
  })
})
