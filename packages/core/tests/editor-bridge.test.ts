import { describe, expect, it } from 'vitest'
import { copyBlocks } from '../src/blocks/clipboard'
import {
  PAGE_BLOCK_LIMIT,
  blocksToClipboard,
  countDrafts,
  htmlToDrafts,
  placeDrafts,
  planClipboardPaste,
  readClipboard,
} from '../src/blocks/clipboard-bridge'
import {
  liveAutoformat,
  liveInlineMark,
  liveSmartPunctuation,
} from '../src/blocks/autoformat-bridge'
import { directionOfText } from '../src/blocks/bidi'
import { directionOf } from '../src/blocks/paste'
import { firstStrongDirection } from '../src/editor/direction'
import {
  DEFAULT_EDITOR_PREFS,
  autoformatFamilies,
  editorColumnStyle,
  setAutoformat,
  setPref,
} from '../src/blocks/editor-prefs'
import { textToRuns, toPlainText, type Block } from '../src/blocks/index'

const block = (over: Partial<Block> & Pick<Block, 'id' | 'type'>): Block => ({
  pageId: 'p',
  parentId: null,
  props: {},
  text: textToRuns(''),
  position: over.id,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
  ...over,
})

describe('one direction rule (editor/direction.ts)', () => {
  it('blocks/bidi and paste read the same first strong letter as the editor', () => {
    const samples = [
      'مرحبا hello',
      'hello مرحبا',
      '123 مرحبا',
      '😀 123',
      '',
      '٣ items',
      'שלום',
      'Привет',
    ]
    for (const sample of samples) {
      expect(directionOfText(sample)).toBe(firstStrongDirection(sample))
      expect(directionOf(sample)).toBe(firstStrongDirection(sample) ?? 'ltr')
    }
  })
  it('Arabic-Indic digits do not decide the direction', () => {
    expect(directionOfText('٣٤ hello')).toBe('ltr')
    expect(directionOfText('٣٤ مرحبا')).toBe('rtl')
  })
})

describe('copy from the live tree', () => {
  const blocks = [
    block({ id: 'h', type: 'heading', props: { level: 2 }, text: textToRuns('عنوان'), dir: 'rtl' }),
    block({ id: 't', type: 'to_do', props: { checked: true }, text: textToRuns('done') }),
    block({
      id: 'c',
      type: 'code',
      props: { language: 'ts', wrap: false },
      text: textToRuns('let a = 1'),
    }),
    block({ id: 'x', type: 'bulleted_list_item', text: textToRuns('not selected') }),
  ]
  const selected = blocksToClipboard(blocks, ['h', 't', 'c'])
  const out = copyBlocks({ blocks: selected })

  it('writes all four formats with level, checked state, language and direction', () => {
    expect(out.internal).toContain('"app":"learning-hub"')
    expect(out.markdown).toBe('## عنوان\n\n- [x] done\n\n```ts\nlet a = 1\n```')
    expect(out.html).toContain('<h2 dir="rtl">عنوان</h2>')
    expect(out.html).toContain('data-language="ts"')
    expect(out.plain).toBe('عنوان\ndone\nlet a = 1')
  })

  it('nests children under a selected parent and skips rows not selected', () => {
    const tree = [
      block({ id: 'a', type: 'toggle', text: textToRuns('a') }),
      block({ id: 'b', parentId: 'a', type: 'paragraph', text: textToRuns('b') }),
    ]
    const nested = blocksToClipboard(tree, ['a', 'b'])
    expect(nested).toHaveLength(1)
    expect(nested[0]!.children?.[0]?.id).toBe('b')
  })

  it('round trips through the internal payload without losing type, props or direction', () => {
    const read = readClipboard({ internal: out.internal, plain: out.plain })
    expect(read?.format).toBe('internal')
    expect(read?.drafts.map((d) => d.type)).toEqual(['heading', 'to_do', 'code'])
    expect(read?.drafts[0]).toMatchObject({ props: { level: 2 }, dir: 'rtl', text: 'عنوان' })
    expect(read?.drafts[1]?.props.checked).toBe(true)
    expect(read?.drafts[2]?.props.language).toBe('ts')
  })
})

describe('paste: first present format wins', () => {
  it('prefers internal, then html, then markdown, then plain', () => {
    const internal = JSON.stringify({
      app: 'learning-hub',
      version: 1,
      blocks: [{ id: 'a', type: 'paragraph', text: 'I' }],
    })
    const html = [{ tag: 'p', children: [{ tag: 'span', text: 'H' }] }]
    expect(
      readClipboard({ internal, html: '<p>H</p>', markdown: 'M', plain: 'P' }, html)?.format,
    ).toBe('internal')
    expect(readClipboard({ html: '<p>H</p>', markdown: 'M', plain: 'P' }, html)?.format).toBe(
      'html',
    )
    expect(readClipboard({ markdown: '# M', plain: 'P' })?.format).toBe('markdown')
    expect(readClipboard({ plain: 'P' })?.format).toBe('plain')
    expect(readClipboard({})).toBeNull()
  })

  it('falls through a present format that yields nothing', () => {
    expect(readClipboard({ internal: '{bad', plain: 'text' })?.format).toBe('plain')
    expect(readClipboard({ html: '<div></div>', plain: 'text' }, [{ tag: 'div' }])?.format).toBe(
      'plain',
    )
  })

  it('a newer payload keeps what it understands and counts what it drops', () => {
    const internal = JSON.stringify({
      app: 'learning-hub',
      version: 9,
      blocks: [{ id: 'a', type: 'paragraph', text: 'x', futureField: 1 }],
    })
    const read = readClipboard({ internal })
    expect(read?.newer).toBe(true)
    expect(read?.dropped).toBe(1)
    expect(read?.drafts[0]?.text).toBe('x')
  })

  it('an unknown block type pastes as a paragraph with its text', () => {
    const internal = JSON.stringify({
      app: 'learning-hub',
      version: 1,
      blocks: [{ id: 'a', type: 'vendor-thing', text: 'kept' }],
    })
    expect(readClipboard({ internal })?.drafts[0]).toMatchObject({
      type: 'paragraph',
      text: 'kept',
    })
  })

  it('mixed-direction HTML keeps dir and strips direction controls from the text', () => {
    const nodes = [
      {
        tag: 'p',
        attrs: { dir: 'rtl' },
        children: [{ tag: 'span', text: 'مرحبا \u202bhello\u202c عالم' }],
      },
      { tag: 'p', attrs: { dir: 'ltr' }, text: 'Hello مرحبا' },
      { tag: 'p', text: 'no dir' },
    ]
    const drafts = htmlToDrafts(nodes)
    expect(drafts.map((d) => d.dir)).toEqual(['rtl', 'ltr', undefined])
    expect(drafts[0]!.text).toBe('مرحبا hello عالم')
    expect(drafts[1]!.text).toBe('Hello مرحبا')
  })

  it('HTML headings, lists, tasks, quotes and code become blocks; a disallowed tag keeps its text', () => {
    const nodes = [
      { tag: 'h1', text: 'T' },
      {
        tag: 'ul',
        children: [
          { tag: 'li', text: 'a' },
          { tag: 'li', text: '[x] done' },
        ],
      },
      { tag: 'ol', children: [{ tag: 'li', text: 'one' }] },
      { tag: 'blockquote', text: 'q' },
      { tag: 'pre', children: [{ tag: 'code', attrs: { 'data-language': 'py' }, text: 'x=1' }] },
      { tag: 'marquee', text: 'loose' },
    ]
    const drafts = htmlToDrafts(nodes)
    expect(drafts.map((d) => d.type)).toEqual([
      'heading',
      'bulleted_list_item',
      'to_do',
      'numbered_list_item',
      'quote',
      'code',
      'paragraph',
    ])
    expect(drafts[2]).toMatchObject({ text: 'done', props: { checked: true } })
    expect(drafts[5]?.props.language).toBe('py')
    expect(drafts[6]?.text).toBe('loose')
  })

  it('Markdown with Arabic text becomes blocks and keeps the Arabic exactly', () => {
    const drafts = readClipboard({ markdown: '# عنوان\n\n- بند أول\n- [x] تم' })?.drafts ?? []
    expect(drafts.map((d) => d.type)).toEqual(['heading', 'bulleted_list_item', 'to_do'])
    expect(drafts.map((d) => d.text)).toEqual(['عنوان', 'بند أول', 'تم'])
  })

  it('plain text splits on blank lines', () => {
    expect(readClipboard({ plain: 'a\nb\n\nc' })?.drafts.map((d) => d.text)).toEqual(['a\nb', 'c'])
  })
})

describe('placing a paste', () => {
  it('places rows in order from the index and nests where the model allows', () => {
    const drafts = readClipboard({
      internal: JSON.stringify({
        app: 'learning-hub',
        version: 1,
        blocks: [
          {
            id: '1',
            type: 'toggle',
            text: 't',
            children: [{ id: '2', type: 'paragraph', text: 'in' }],
          },
          { id: '3', type: 'paragraph', text: 'after' },
        ],
      }),
    })!.drafts
    let n = 0
    const rows = placeDrafts(drafts, { parentId: null, index: 4, depth: 0 }, () => `n${(n += 1)}`)
    expect(rows.map((r) => [r.id, r.parentId, r.index])).toEqual([
      ['n1', null, 4],
      ['n2', 'n1', 0],
      ['n3', null, 5],
    ])
  })

  it('a child a heading cannot hold becomes the next sibling instead of refusing the paste', () => {
    const drafts = readClipboard({
      internal: JSON.stringify({
        app: 'learning-hub',
        version: 1,
        blocks: [
          {
            id: '1',
            type: 'heading',
            text: 'h',
            children: [{ id: '2', type: 'paragraph', text: 'p' }],
          },
        ],
      }),
    })!.drafts
    let n = 0
    const rows = placeDrafts(drafts, { parentId: null, index: 0, depth: 0 }, () => `n${(n += 1)}`)
    expect(rows.map((r) => [r.type, r.parentId, r.index])).toEqual([
      ['heading', null, 0],
      ['paragraph', null, 1],
    ])
  })

  it('refuses a paste past the page limit with a count and inserts nothing', () => {
    const drafts = readClipboard({ plain: 'a\n\nb\n\nc' })!.drafts
    expect(countDrafts(drafts)).toBe(3)
    const plan = planClipboardPaste({
      drafts,
      targetKind: 'text',
      text: '',
      caret: 0,
      pageCount: PAGE_BLOCK_LIMIT - 2,
    })
    expect(plan).toEqual({ action: 'refuse', wouldAdd: 3, limit: PAGE_BLOCK_LIMIT })
  })

  it('splits the text at the caret for several blocks in the middle of a text row', () => {
    const drafts = readClipboard({ plain: 'a\n\nb' })!.drafts
    expect(
      planClipboardPaste({ drafts, targetKind: 'text', text: 'hello', caret: 2, pageCount: 1 }),
    ).toMatchObject({
      action: 'split-insert',
      before: 'he',
      after: 'llo',
    })
  })
})

describe('autoformat in the live editor', () => {
  it('a block rule fires on the completing character and keeps the text after the caret', () => {
    expect(liveAutoformat({ blockType: 'paragraph', text: '## rest', caret: 3 })).toEqual({
      type: 'heading',
      props: { level: 2 },
      text: 'rest',
    })
    expect(liveAutoformat({ blockType: 'paragraph', text: '[x] ', caret: 4 })).toMatchObject({
      type: 'to_do',
      props: { checked: true },
    })
    expect(liveAutoformat({ blockType: 'paragraph', text: '---', caret: 3 })).toMatchObject({
      type: 'divider',
    })
  })

  it('works the same in a right-to-left block, because triggers are read in logical order', () => {
    expect(liveAutoformat({ blockType: 'paragraph', text: '- مرحبا', caret: 2 })).toEqual({
      type: 'bulleted_list_item',
      props: {},
      text: 'مرحبا',
    })
  })

  it('a family switched off does not fire, and the older toggle trigger obeys its family', () => {
    expect(
      liveAutoformat({ blockType: 'paragraph', text: '# ', caret: 2, prefs: { heading: false } }),
    ).toBeNull()
    expect(liveAutoformat({ blockType: 'paragraph', text: '+> ', caret: 3 })?.type).toBe('toggle')
    expect(
      liveAutoformat({ blockType: 'paragraph', text: '+> ', caret: 3, prefs: { quote: false } }),
    ).toBeNull()
    expect(
      liveAutoformat({ blockType: 'paragraph', text: '!> ', caret: 3, prefs: { callout: false } }),
    ).toBeNull()
  })

  it('nothing fires in a code block or during composition; a fence needs Enter', () => {
    expect(liveAutoformat({ blockType: 'code', text: '# ', caret: 2 })).toBeNull()
    expect(
      liveAutoformat({ blockType: 'paragraph', text: '# ', caret: 2, composing: true }),
    ).toBeNull()
    expect(liveAutoformat({ blockType: 'paragraph', text: '```ts', caret: 5 })).toBeNull()
    expect(
      liveAutoformat({ blockType: 'paragraph', text: '```ts', caret: 5, enter: true }),
    ).toEqual({
      type: 'code',
      props: { language: 'ts', wrap: false },
      text: '',
    })
  })

  it('a heading deeper than the model allows stays as typed', () => {
    expect(liveAutoformat({ blockType: 'paragraph', text: '#### ', caret: 5 })).toBeNull()
  })

  it('an inline mark fires on the closing delimiter and removes the delimiters', () => {
    const runs = textToRuns('say **hi**')
    const out = liveInlineMark({ blockType: 'paragraph', text: 'say **hi**', caret: 10, runs })
    expect(out?.text).toBe('say hi')
    expect(toPlainText(out!.runs)).toBe('say hi')
    expect(out?.runs.find((r) => r.t === 'hi')?.m).toEqual({ b: true })
    expect(out?.caret).toBe(6)
  })

  it('an inline mark works around Arabic text and is off when the family is off', () => {
    const text = '**مرحبا**'
    const out = liveInlineMark({
      blockType: 'paragraph',
      text,
      caret: text.length,
      runs: textToRuns(text),
    })
    expect(out?.text).toBe('مرحبا')
    expect(out?.runs[0]?.m).toEqual({ b: true })
    expect(
      liveInlineMark({
        blockType: 'paragraph',
        text,
        caret: text.length,
        runs: textToRuns(text),
        prefs: { 'inline-marks': false },
      }),
    ).toBeNull()
  })

  it('smart punctuation is off unless the person turns it on', () => {
    expect(liveSmartPunctuation({ blockType: 'paragraph', text: 'wait...', caret: 7 })).toBeNull()
    expect(
      liveSmartPunctuation({
        blockType: 'paragraph',
        text: 'wait...',
        caret: 7,
        prefs: { 'smart-punctuation': true },
      }),
    ).toEqual({ text: 'wait\u2026', caret: 5 })
  })
})

describe('editor preferences', () => {
  it('hands the rule engine only known families with real booleans', () => {
    const prefs = {
      ...DEFAULT_EDITOR_PREFS,
      autoformat: { heading: false, bogus: true, list: 'no' as unknown as boolean },
    }
    expect(autoformatFamilies(prefs)).toEqual({ heading: false })
    expect(autoformatFamilies(setAutoformat(DEFAULT_EDITOR_PREFS, 'quote', false))).toEqual({
      quote: false,
    })
  })

  it('width, size, font and spacing become the column style', () => {
    expect(editorColumnStyle(DEFAULT_EDITOR_PREFS)).toMatchObject({
      maxWidth: '42rem',
      zoom: '1',
      '--tw-leading': '1.6',
    })
    const big = setPref(setPref(DEFAULT_EDITOR_PREFS, 'width', 'full'), 'textSize', 'large')
    expect(editorColumnStyle(big)).toMatchObject({ maxWidth: 'none', zoom: '1.25' })
  })
})
