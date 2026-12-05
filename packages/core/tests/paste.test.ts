import { describe, expect, it } from 'vitest'
import {
  PAYLOAD_VERSION,
  PROGRESS_BLOCK_THRESHOLD,
  chooseFormat,
  directionOf,
  plainTextBlocks,
  planPaste,
  readPayload,
  sanitizeNode,
  urlChoices,
} from '../src/blocks/paste'

describe('paste format and payload (BLK-090)', () => {
  it('takes the first present format in the fixed order', () => {
    expect(chooseFormat({ internal: '{}', html: '<p>x</p>', markdown: 'x', plain: 'x' })).toBe(
      'internal',
    )
    expect(chooseFormat({ html: '<p>x</p>', markdown: 'x', plain: 'x' })).toBe('html')
    expect(chooseFormat({ markdown: 'x', plain: 'x' })).toBe('markdown')
    expect(chooseFormat({ plain: 'x' })).toBe('plain')
    expect(chooseFormat({ plain: '   ' })).toBeNull()
    expect(chooseFormat({})).toBeNull()
  })

  it('reads an internal payload and counts the fields it does not understand', () => {
    const raw = JSON.stringify({
      app: 'learning-hub',
      version: PAYLOAD_VERSION,
      blocks: [{ id: 'b1', type: 'text', text: 'hi' }],
    })
    expect(readPayload(raw)).toEqual({
      blocks: [{ id: 'b1', type: 'text', text: 'hi' }],
      unknown: 0,
      newer: false,
    })
  })

  it('marks a newer payload and counts the dropped fields', () => {
    const raw = JSON.stringify({
      app: 'learning-hub',
      version: PAYLOAD_VERSION + 1,
      blocks: [{ id: 'b1', type: 'text', text: 'hi', sparkle: 1, glow: 2 }],
    })
    const read = readPayload(raw)!
    expect(read.newer).toBe(true)
    expect(read.unknown).toBe(2)
  })

  it('refuses a payload from another app or with no blocks', () => {
    expect(readPayload('{"app":"other","version":1,"blocks":[]}')).toBeNull()
    expect(readPayload('{"app":"learning-hub","version":1}')).toBeNull()
    expect(readPayload('not json')).toBeNull()
  })
})

describe('sanitizer (BLK-090 rule 3)', () => {
  it('unwraps a disallowed tag and keeps its text', () => {
    expect(sanitizeNode({ tag: 'marquee', text: 'keep me' })).toEqual([
      { tag: 'span', attrs: {}, text: 'keep me' },
    ])
  })

  it('keeps an allowed tag and the dir and lang attributes', () => {
    expect(
      sanitizeNode({ tag: 'p', attrs: { dir: 'rtl', lang: 'ar', class: 'x' }, text: 'نص' }),
    ).toEqual([{ tag: 'p', attrs: { dir: 'rtl', lang: 'ar' }, text: 'نص' }])
  })

  it('drops an attribute outside the short allowlist', () => {
    expect(
      sanitizeNode({ tag: 'a', attrs: { href: 'https://a.test', onclick: 'x' }, text: 'l' }),
    ).toEqual([{ tag: 'a', attrs: { href: 'https://a.test' }, text: 'l' }])
  })

  it('sanitizes children through a disallowed wrapper', () => {
    const out = sanitizeNode({
      tag: 'div',
      children: [
        { tag: 'p', text: 'a' },
        { tag: 'p', text: 'b' },
      ],
    })
    expect(out.map((n) => n.text)).toEqual(['a', 'b'])
  })
})

describe('paste planning', () => {
  it('offers the three choices only for a url alone on an empty block', () => {
    expect(urlChoices({ blockText: '', url: 'https://a.test/x' })).toEqual([
      'bookmark',
      'inline-link',
      'plain',
    ])
    expect(urlChoices({ blockText: 'https://a.test/x', url: 'https://a.test/x' })).toHaveLength(3)
    expect(urlChoices({ blockText: 'see this', url: 'https://a.test/x' })).toBeNull()
  })

  it('always inserts plain text into a code block', () => {
    expect(
      planPaste({
        targetKind: 'code',
        text: 'a\nb',
        caret: 0,
        incoming: 3,
        pageCount: 0,
        pageLimit: 100,
      }),
    ).toEqual({
      action: 'plain-text',
      text: 'a\nb',
    })
  })

  it('splits the text at the caret when blocks land mid-text', () => {
    expect(
      planPaste({
        targetKind: 'text',
        text: 'hello world',
        caret: 5,
        incoming: 2,
        pageCount: 0,
        pageLimit: 100,
      }),
    ).toEqual({
      action: 'split-insert',
      before: 'hello',
      after: ' world',
      blocks: 2,
    })
  })

  it('refuses a paste past the page limit with the count and inserts nothing', () => {
    expect(
      planPaste({
        targetKind: 'empty',
        text: '',
        caret: 0,
        incoming: 60,
        pageCount: 90,
        pageLimit: 100,
      }),
    ).toEqual({
      action: 'refuse',
      wouldAdd: 60,
      limit: 100,
    })
  })

  it('shows progress only over 500 blocks', () => {
    const under = planPaste({
      targetKind: 'empty',
      text: '',
      caret: 0,
      incoming: PROGRESS_BLOCK_THRESHOLD,
      pageCount: 0,
      pageLimit: 10_000,
    })
    expect(under).toMatchObject({ action: 'insert-blocks', progress: false })
    const over = planPaste({
      targetKind: 'empty',
      text: '',
      caret: 0,
      incoming: PROGRESS_BLOCK_THRESHOLD + 1,
      pageCount: 0,
      pageLimit: 10_000,
    })
    expect(over).toMatchObject({ action: 'insert-blocks', progress: true })
  })

  it('keeps a single newline inside one block and splits on a blank line', () => {
    expect(plainTextBlocks('one\ntwo\n\nthree')).toEqual(['one\ntwo', 'three'])
    expect(plainTextBlocks('   ')).toEqual([])
  })

  it('takes the direction from the first strong character', () => {
    expect(directionOf('مرحبا hello')).toBe('rtl')
    expect(directionOf('hello مرحبا')).toBe('ltr')
    expect(directionOf('123 456')).toBe('ltr')
  })
})
