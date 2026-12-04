/** The URL paste choices: when a paste is offered them, and what each choice writes. */
import { describe, expect, it } from 'vitest'
import { applyUrlChoice, pastedUrl, urlChoices, urlLabel } from '../src/blocks/paste'

describe('pastedUrl', () => {
  it('takes one http or https address and nothing else', () => {
    expect(pastedUrl(' https://www.example.org/a?b=1 \n')).toBe('https://www.example.org/a?b=1')
    expect(pastedUrl('http://example.org')).toBe('http://example.org')
    expect(pastedUrl('see https://example.org')).toBeNull()
    expect(pastedUrl('https://example.org\nhttps://example.net')).toBeNull()
    expect(pastedUrl('mailto:a@example.org')).toBeNull()
    expect(pastedUrl('javascript:alert(1)')).toBeNull()
    expect(pastedUrl('not a url')).toBeNull()
    expect(pastedUrl(undefined)).toBeNull()
    expect(pastedUrl(`https://example.org/${'a'.repeat(2100)}`)).toBeNull()
  })
})

describe('choices and results', () => {
  it('offers the three choices only on an empty block', () => {
    expect(urlChoices({ blockText: '', url: 'https://example.org' })).toEqual([
      'bookmark',
      'inline-link',
      'plain',
    ])
    expect(urlChoices({ blockText: 'some words', url: 'https://example.org' })).toBeNull()
  })

  it('names a link by its host without www', () => {
    expect(urlLabel('https://www.example.org/x')).toBe('example.org')
    expect(urlLabel('http://docs.example.org:8080/x')).toBe('docs.example.org:8080')
  })

  it('writes plain text, an inline link or a one row link list', () => {
    const url = 'https://www.example.org/x'
    expect(applyUrlChoice('plain', url)).toEqual({ kind: 'text', text: url })
    expect(applyUrlChoice('inline-link', url)).toEqual({
      kind: 'text',
      text: '[example.org](https://www.example.org/x)',
    })
    expect(applyUrlChoice('bookmark', url)).toEqual({
      kind: 'links',
      props: { rows: [{ name: 'example.org', address: url }] },
    })
  })
})
