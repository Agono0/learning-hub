import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PREFS,
  FAMILIES,
  RULE_ORDER,
  applyBlockRule,
  applyInlineRule,
  blockedContext,
  reverseText,
  smartPunctuation,
} from '../src/blocks/autoformat/index'

const type = (
  text: string,
  opts: {
    enter?: boolean
    context?: 'paragraph' | 'code-block' | 'inline-code' | 'composing'
  } = {},
) => applyBlockRule({ text, caret: text.length, ...opts })

describe('rule registry (BLK-120)', () => {
  it('gives every family a default and a place in the fixed order', () => {
    for (const family of FAMILIES) {
      expect(typeof DEFAULT_PREFS[family]).toBe('boolean')
      expect(RULE_ORDER).toContain(family)
    }
    expect(RULE_ORDER).toHaveLength(FAMILIES.length)
    expect(DEFAULT_PREFS['smart-punctuation']).toBe(false)
    for (const family of FAMILIES)
      if (family !== 'smart-punctuation') expect(DEFAULT_PREFS[family]).toBe(true)
  })

  it('never fires in a code block, inline code or composition', () => {
    expect(blockedContext('code-block')).toBe(true)
    expect(blockedContext('inline-code')).toBe(true)
    expect(blockedContext('composing')).toBe(true)
    expect(type('# ', { context: 'code-block' })).toBeNull()
    expect(type('- ', { context: 'composing' })).toBeNull()
    expect(applyInlineRule({ text: '**b**', caret: 5, context: 'inline-code' })).toBeNull()
  })

  it('fires at most one rule per keystroke', () => {
    const hit = type('> ')
    expect(hit).toMatchObject({ family: 'quote' })
    expect(hit!.family).toBe('quote')
  })

  it('respects a disabled family', () => {
    expect(applyBlockRule({ text: '# ', caret: 2, prefs: { heading: false } })).toBeNull()
    expect(
      applyInlineRule({ text: '**b**', caret: 5, prefs: { 'inline-marks': false } }),
    ).toBeNull()
  })
})

describe('block rules', () => {
  it('turns one to six hashes into a heading and refuses seven', () => {
    expect(type('# ')).toMatchObject({ family: 'heading', meta: { level: 1 } })
    expect(type('###### ')).toMatchObject({ meta: { level: 6 } })
    expect(type('####### ')).toBeNull()
  })

  it('keeps the text after the caret', () => {
    const hit = applyBlockRule({ text: '# after', caret: 2 })
    expect(hit).toMatchObject({ family: 'heading', rest: 'after' })
  })

  it('creates bullet, ordered and to-do items', () => {
    expect(type('- ')).toMatchObject({ family: 'list', kind: 'bullet' })
    expect(type('* ')).toMatchObject({ kind: 'bullet' })
    expect(type('+ ')).toMatchObject({ kind: 'bullet' })
    expect(type('1. ')).toMatchObject({ kind: 'ordered', meta: { start: 1 } })
    expect(type('3) ')).toMatchObject({ kind: 'ordered', meta: { start: 3 } })
    expect(type('[] ')).toMatchObject({ kind: 'todo', meta: { checked: false } })
    expect(type('[x] ')).toMatchObject({ kind: 'todo', meta: { checked: true } })
  })

  it('never fires on a marker in the middle of text', () => {
    expect(type('a - b')).toBeNull()
    expect(type('text # ')).toBeNull()
  })

  it('creates a quote and a callout, falling back to literal text for an unknown type', () => {
    expect(type('> ')).toMatchObject({ family: 'quote' })
    expect(type('> [!WARNING] ')).toMatchObject({ family: 'callout', meta: { type: 'warning' } })
    expect(type('> [!nope] ')).toBeNull()
    expect(type('>> ')).toBeNull()
  })

  it('fires the divider on the third character and never on mixed characters', () => {
    expect(type('---')).toMatchObject({ family: 'divider', reverse: '---' })
    expect(type('___')).toMatchObject({ family: 'divider', reverse: '___' })
    expect(type('***')).toMatchObject({ family: 'divider' })
    expect(type('--')).toBeNull()
    expect(type('-*_')).toBeNull()
  })

  it('creates a code block only on Enter and keeps an unknown language as typed', () => {
    expect(type('```')).toBeNull()
    expect(type('```', { enter: true })).toMatchObject({
      family: 'code-fence',
      meta: { language: '' },
    })
    expect(type('```ts', { enter: true })).toMatchObject({
      family: 'code-fence',
      meta: { language: 'ts' },
    })
    expect(type('```notalang', { enter: true })).toMatchObject({ meta: { language: 'notalang' } })
    expect(type('~~~', { enter: true })).toBeNull()
  })

  it('creates an equation block', () => {
    expect(type('$$ ')).toMatchObject({ family: 'equation' })
  })
})

describe('inline marks', () => {
  const fire = (text: string) => applyInlineRule({ text, caret: text.length })

  it('wraps bold, italic, strike and code', () => {
    expect(fire('**b**')).toMatchObject({ kind: 'bold', meta: { text: 'b' } })
    expect(fire('*i*')).toMatchObject({ kind: 'italic' })
    expect(fire('_i_')).toMatchObject({ kind: 'italic' })
    expect(fire('~~s~~')).toMatchObject({ kind: 'strike' })
    expect(fire('`c`')).toMatchObject({ kind: 'code' })
  })

  it('takes the longest delimiter so ** never fires as two italics', () => {
    expect(fire('**b**')).toMatchObject({ kind: 'bold' })
  })

  it('needs non-whitespace between the delimiters and no intra-word pair', () => {
    expect(fire('** **')).toBeNull()
    expect(applyInlineRule({ text: 'a*b*c', caret: 4 })).toBeNull()
    expect(applyInlineRule({ text: '*i* and', caret: 3 })).toMatchObject({ kind: 'italic' })
  })

  it('needs a closing delimiter at the caret', () => {
    expect(fire('**b**x')).toBeNull()
  })
})

describe('reversal and smart punctuation', () => {
  it('restores the exact typed characters', () => {
    expect(reverseText({ family: 'divider', kind: 'divider', rest: '', reverse: '___' }, '')).toBe(
      '___',
    )
    expect(
      reverseText({ family: 'heading', kind: 'heading', rest: '', reverse: '## ' }, 'Title'),
    ).toBe('## Title')
  })

  it('is off by default and replaces quotes and ellipsis when used', () => {
    expect(DEFAULT_PREFS['smart-punctuation']).toBe(false)
    expect(smartPunctuation('say "hi"...')).toBe('say \u201chi\u201d\u2026')
    expect(smartPunctuation("it's")).toBe('it\u2019s')
  })
})
