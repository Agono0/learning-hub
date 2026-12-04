import { describe, expect, it } from 'vitest'
import { consumeCut, copyBlocks, cutBlocks, expandSelection } from '../src/blocks/clipboard'
import {
  blockStyle,
  directionOfText,
  exportMarkdown,
  hasDirectionControls,
  pageDirection,
  resolveDirection,
  stripDirectionControls,
} from '../src/blocks/bidi'
import {
  DEFAULT_EDITOR_PREFS,
  PAGE_SCOPED,
  mergePrefs,
  readPrefs,
  writePrefs,
} from '../src/blocks/editor-prefs'

describe('copy and cut (BLK-101)', () => {
  const blocks = [
    { id: 'b1', type: 'text', text: 'hello' },
    { id: 'b2', type: 'code', text: 'let x = 1', language: 'ts' },
  ]

  it('writes all four formats from one selection', () => {
    const out = copyBlocks({ blocks })
    expect(out.internal).toContain('"app":"learning-hub"')
    expect(out.html).toContain('<p>hello</p>')
    expect(out.markdown).toContain('```ts')
    expect(out.plain).toBe('hello\nlet x = 1')
  })

  it('writes text formats only for a partial text selection', () => {
    const out = copyBlocks({ blocks, partialText: 'part' })
    expect(out.internal).toBeUndefined()
    expect(out.plain).toBe('part')
  })

  it('keeps the language tag so a paste back restores it', () => {
    expect(copyBlocks({ blocks }).html).toContain('data-language="ts"')
  })

  it('includes hidden children of a selected parent', () => {
    const tree = [
      {
        id: 'p',
        type: 'toggle',
        text: 'p',
        children: [{ id: 'c', type: 'text', text: 'c', hidden: true }],
      },
    ]
    expect(expandSelection(tree).map((b) => b.id)).toEqual(['p', 'c'])
    expect(expandSelection([{ id: 'h', type: 'text', text: 'h', hidden: true }])).toEqual([])
  })

  it('copies a synced block as a reference, or detached on request', () => {
    const synced = [{ id: 's1', type: 'text', text: 'x', synced: { instanceOf: 's0' } }]
    expect(copyBlocks({ blocks: synced }).internal).toContain('instanceOf')
    expect(copyBlocks({ blocks: synced, detachSynced: true }).internal).not.toContain('instanceOf')
  })

  it('marks a cut and clears the marks on the first paste', () => {
    const marks = cutBlocks(['a', 'b'])
    expect(marks).toEqual({ cut: ['a', 'b'], cleared: false })
    expect(consumeCut(marks)).toEqual({ cut: [], cleared: true })
  })
})

describe('per-block direction (BLK-108)', () => {
  it('takes the first strong character and ignores numbers and emoji', () => {
    expect(directionOfText('مرحبا hello')).toBe('rtl')
    expect(directionOfText('hello مرحبا')).toBe('ltr')
    expect(directionOfText('😀 123')).toBeNull()
    expect(directionOfText('')).toBeNull()
  })

  it('takes the page default for an empty block', () => {
    expect(pageDirection('ar-EG')).toBe('rtl')
    expect(pageDirection('he')).toBe('rtl')
    expect(pageDirection('en-US')).toBe('ltr')
    expect(resolveDirection({ text: '', pageLanguage: 'ar' })).toEqual({
      direction: 'rtl',
      source: 'page',
    })
  })

  it('lets an override win over the text', () => {
    expect(resolveDirection({ text: 'مرحبا', setting: 'ltr', pageLanguage: 'ar' })).toEqual({
      direction: 'ltr',
      source: 'override',
    })
    expect(resolveDirection({ text: 'hello', pageLanguage: 'en' })).toEqual({
      direction: 'ltr',
      source: 'text',
    })
  })

  it('aligns right and puts the marker on the right in rtl', () => {
    expect(blockStyle('rtl')).toEqual({ textAlign: 'right', listMarkerSide: 'right' })
    expect(blockStyle('ltr')).toEqual({ textAlign: 'left', listMarkerSide: 'left' })
  })

  it('never stores direction controls and exports markdown without them', () => {
    const dirty = `a\u200fb\u202ec`
    expect(hasDirectionControls(dirty)).toBe(true)
    expect(stripDirectionControls(dirty)).toBe('abc')
    expect(exportMarkdown(dirty)).toBe('abc')
    expect(hasDirectionControls('abc')).toBe(false)
  })
})

describe('editor preferences (BLK-110)', () => {
  it('documents every default', () => {
    expect(DEFAULT_EDITOR_PREFS).toMatchObject({
      width: 'narrow',
      textSize: 'default',
      font: 'system',
      lineSpacing: 'default',
      spellcheck: true,
      digits: 'typed',
      vimMode: false,
    })
    expect(PAGE_SCOPED).toEqual(['width', 'font'])
  })

  it('falls back to defaults on a malformed blob and flags it', () => {
    expect(readPrefs('{oops')).toEqual({
      prefs: { ...DEFAULT_EDITOR_PREFS },
      unknown: {},
      malformed: true,
    })
    expect(readPrefs('[]').malformed).toBe(true)
    expect(readPrefs(null)).toEqual({
      prefs: { ...DEFAULT_EDITOR_PREFS },
      unknown: {},
      malformed: false,
    })
  })

  it('preserves unknown keys on write so a newer client does not strip them', () => {
    const read = readPrefs(JSON.stringify({ width: 'wide', futureFlag: 'keep' }))
    expect(read.prefs.width).toBe('wide')
    expect(read.unknown).toEqual({ futureFlag: 'keep' })
    const written = JSON.parse(writePrefs(read.prefs, read.unknown))
    expect(written.futureFlag).toBe('keep')
    expect(written.width).toBe('wide')
  })

  it('ignores an invalid enum value and keeps the default', () => {
    expect(readPrefs(JSON.stringify({ width: 'gigantic', font: 'serif' })).prefs).toMatchObject({
      width: 'narrow',
      font: 'serif',
    })
  })

  it('merges a page override over the user settings', () => {
    expect(mergePrefs({ ...DEFAULT_EDITOR_PREFS, width: 'narrow' }, { width: 'full' }).width).toBe(
      'full',
    )
    expect(mergePrefs({ ...DEFAULT_EDITOR_PREFS }, {}).textSize).toBe('default')
  })
})
