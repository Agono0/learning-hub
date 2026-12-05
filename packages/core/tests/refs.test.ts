import { describe, expect, it } from 'vitest'
import { markdownToRuns } from '../src/blocks'
import { normalizePageTarget } from '../src/pages/links'
import { defaultRegistry, parseBlock, textToRuns, type Block } from '../src/blocks'
import {
  endsWithBlockIdToken,
  headingKey,
  isBlockIdToken,
  normalizeBlockId,
  parseRefTarget,
  resolveRefAnchor,
  takeBlockIdToken,
} from '../src/blocks'

const ID = '01HZX3K9M2Q4R5T6V7W8X9Y0ZA'

describe('block id tokens', () => {
  it('accepts 26 Crockford characters in either case and stores uppercase', () => {
    expect(isBlockIdToken(ID)).toBe(true)
    expect(isBlockIdToken(ID.toLowerCase())).toBe(true)
    expect(normalizeBlockId(ID.toLowerCase())).toBe(ID)
  })
  it('rejects wrong length and the letters I, L, O and U', () => {
    expect(isBlockIdToken(ID.slice(1))).toBe(false)
    expect(isBlockIdToken(`${ID}0`)).toBe(false)
    for (const bad of ['I', 'L', 'O', 'U']) expect(isBlockIdToken(bad + ID.slice(1))).toBe(false)
    expect(normalizeBlockId('x')).toBeNull()
    expect(normalizeBlockId(5)).toBeNull()
  })
  it('takes a trailing token off a line', () => {
    expect(takeBlockIdToken(`Some text ^${ID.toLowerCase()}`)).toEqual({
      text: 'Some text',
      id: ID,
    })
    expect(takeBlockIdToken(`^${ID}`)).toEqual({ text: '', id: ID })
    expect(takeBlockIdToken(`text ^${ID}  `).id).toBe(ID)
  })
  it('does not take an escaped, embedded or malformed token', () => {
    expect(takeBlockIdToken(`text \\^${ID}`).id).toBeNull()
    expect(takeBlockIdToken(`text^${ID}`).id).toBeNull()
    expect(takeBlockIdToken(`text ^${ID} more`).id).toBeNull()
    expect(takeBlockIdToken('text ^short').id).toBeNull()
    expect(endsWithBlockIdToken(`a ^${ID}`)).toBe(true)
    expect(endsWithBlockIdToken('a')).toBe(false)
  })
})

describe('parseRefTarget', () => {
  it('reads a plain page', () => {
    expect(parseRefTarget('Page')).toEqual({ page: 'Page' })
    expect(parseRefTarget('  Page  ')).toEqual({ page: '  Page  ' })
  })
  it('splits the alias at the first bar', () => {
    expect(parseRefTarget('Page|shown | text')).toEqual({ page: 'Page', alias: 'shown | text' })
    expect(parseRefTarget('Page|')).toEqual({ page: 'Page' })
  })
  it('splits the target at the first hash and keeps later hashes in the heading', () => {
    expect(parseRefTarget('Page#Heading')).toEqual({ page: 'Page', heading: 'Heading' })
    expect(parseRefTarget('Page#C# basics#2')).toEqual({ page: 'Page', heading: 'C# basics#2' })
    expect(parseRefTarget('Page#')).toEqual({ page: 'Page' })
  })
  it('reads a block id after #^ and normalizes it to uppercase', () => {
    expect(parseRefTarget(`Page#^${ID.toLowerCase()}`)).toEqual({ page: 'Page', blockId: ID })
  })
  it('treats a fragment that is not a block id as heading text', () => {
    expect(parseRefTarget('Page#^short')).toEqual({ page: 'Page', heading: '^short' })
    expect(parseRefTarget(`Page#^${ID}x`)).toEqual({ page: 'Page', heading: `^${ID}x` })
  })
  it('reads same-page references', () => {
    expect(parseRefTarget('#Heading')).toEqual({ page: '', heading: 'Heading' })
    expect(parseRefTarget(`#^${ID}`)).toEqual({ page: '', blockId: ID })
  })
  it('combines target and alias', () => {
    expect(parseRefTarget('Page#Heading|Go')).toEqual({
      page: 'Page',
      heading: 'Heading',
      alias: 'Go',
    })
    expect(parseRefTarget('Page|a#b')).toEqual({ page: 'Page', alias: 'a#b' })
  })
  it('never throws on odd input', () => {
    expect(parseRefTarget('')).toEqual({ page: '' })
    expect(parseRefTarget('|#^')).toEqual({ page: '', alias: '#^' })
    expect(parseRefTarget('#^')).toEqual({ page: '', heading: '^' })
  })
})

describe('headingKey', () => {
  it('ignores case and spacing', () => {
    expect(headingKey('  Hello   World ')).toBe(headingKey('hello world'))
  })
  it('ignores Arabic diacritics and tatweel', () => {
    expect(headingKey('مُحَمَّد')).toBe(headingKey('محمد'))
    expect(headingKey('مـــحمد')).toBe(headingKey('محمد'))
  })
  it('folds alef forms', () => {
    expect(headingKey('أحمد')).toBe(headingKey('احمد'))
    expect(headingKey('إسلام')).toBe(headingKey('اسلام'))
    expect(headingKey('آمن')).toBe(headingKey('امن'))
  })
  it('keeps different words different', () => {
    expect(headingKey('كتاب')).not.toBe(headingKey('كتب'))
  })
  it('applies NFKC', () => {
    expect(headingKey('ｆｕｌｌ')).toBe('full')
  })
})

describe('agreement with the shipped reader and resolver', () => {
  const samples = [
    'Page',
    ' Page ',
    'Page#Heading',
    'Page#C# basics',
    '#Heading',
    `#^${ID}`,
    `Page#^${ID.toLowerCase()}`,
    `Page#^${ID} `,
    'Page#^short',
    'Page|alias',
    'Page#Head|alias',
    'Page |a| b',
    ' P # H | A ',
    'صفحة#عنوان|اسم',
    'Page#',
    '|x',
  ]
  it('parseRefTarget reads the same fields markdownToRuns stores', () => {
    for (const raw of samples) {
      const ref = markdownToRuns(`[[${raw}]]`)[0]?.ref
      expect(ref?.kind).toBe('page')
      if (ref?.kind !== 'page') continue
      const parsed = parseRefTarget(raw)
      expect({
        page: ref.title ?? '',
        alias: ref.alias,
        heading: ref.heading,
        blockId: ref.blockId,
      }).toEqual({
        page: parsed.page,
        alias: parsed.alias,
        heading: parsed.heading,
        blockId: parsed.blockId,
      })
    }
  })
  it('headingKey equals the resolver rule (normalizePageTarget)', () => {
    for (const text of [
      '  Hello   World ',
      'مُحَمَّد',
      'أحمد',
      'إسلام',
      'على',
      'مـــحمد',
      'ｆｕｌｌ',
      'a\u200Bb',
      'Ünï',
    ]) {
      expect(headingKey(text)).toBe(normalizePageTarget(text))
    }
  })
})

describe('resolveRefAnchor', () => {
  const mk = (id: string, type: string, text: string, position: string, pageId = 'p1'): Block =>
    parseBlock(
      defaultRegistry,
      { id, type, props: type === 'heading' ? { level: 1 } : {}, text: textToRuns(text), position },
      pageId,
    )
  const h = mk('01HZX3K9M2Q4R5T6V7W8X9Y0ZA', 'heading', 'Intro', 'a')
  const para = mk('01HZX3K9M2Q4R5T6V7W8X9Y0ZB', 'paragraph', 'text', 'b')
  const other = mk('01HZX3K9M2Q4R5T6V7W8X9Y0ZC', 'heading', 'Intro', 'a', 'p2')
  const blocks = [h, para, other]
  it('points at the page when there is no fragment', () => {
    expect(resolveRefAnchor(parseRefTarget('Page'), blocks, 'p1')).toEqual({
      status: 'page',
      block: null,
    })
  })
  it('finds a heading and a block id (any case) on the target page only', () => {
    expect(resolveRefAnchor(parseRefTarget('P#intro'), blocks, 'p1').block?.id).toBe(h.id)
    expect(resolveRefAnchor(parseRefTarget('P#intro'), blocks, 'p2').block?.id).toBe(other.id)
    const lower = `P#^${para.id.toLowerCase()}`
    expect(resolveRefAnchor(parseRefTarget(lower), blocks, 'p1').block?.id).toBe(para.id)
    expect(resolveRefAnchor(parseRefTarget(lower), blocks, 'p2').status).toBe('missing')
  })
  it('reports a missing fragment and ignores deleted blocks', () => {
    expect(resolveRefAnchor(parseRefTarget('P#Nope'), blocks, 'p1').status).toBe('missing')
    const gone = { ...h, deletedAt: 5 }
    expect(resolveRefAnchor(parseRefTarget('P#Intro'), [gone], 'p1').status).toBe('missing')
  })
})
