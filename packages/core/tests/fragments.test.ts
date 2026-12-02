import { describe, it, expect } from 'vitest'
import type { InkStroke } from '../src/ink'
import { CATALOGS } from '../src/i18n/index'
import {
  deleteFragment,
  diagramBounds,
  diagramExport,
  diagramFragment,
  exportFragments,
  formulaCopyText,
  formulaFragment,
  formulaLooksRenderable,
  formulaSpokenText,
  fragmentRecordKey,
  fragmentUsage,
  importFragments,
  insertFragment,
  kindFilters,
  libraryCounts,
  mergeFragments,
  moveSelection,
  normalizeTags,
  planDelete,
  previewOf,
  refreshLinkedInsert,
  saveFragment,
  searchFragments,
  tagCounts,
  undoSave,
  undoDelete,
  zoomTo,
  type Fragment,
  type NoteRef,
} from '../src/fragments'

const NOW = new Date('2026-12-02T09:00:00Z')
const DOC = '0123456789ab cdXXXX'

const textFragment = (over: Partial<Fragment> = {}): Fragment => ({
  id: 'frag-1',
  kind: 'text',
  text: 'ab cd',
  title: 'ab cd',
  tags: [],
  source: { docId: 'doc-1', start: 10, end: 15 },
  createdAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
  ...over,
})

describe('FRG-008 fragment tests', () => {
  it('save_offsets_10_15', () => {
    const saved = saveFragment({
      kind: 'text',
      text: DOC.slice(10, 15),
      source: { docId: 'doc-1', start: 10, end: 15 },
      now: NOW,
    })
    expect(saved.ok).toBe(true)
    if (!saved.ok) return
    expect(saved.fragment.text).toBe('ab cd')
    expect(saved.fragment.source).toEqual({ docId: 'doc-1', start: 10, end: 15 })
    expect(saved.fragment.kind).toBe('text')
  })

  it('empty_selection_rejected', () => {
    const empty = saveFragment({
      kind: 'text',
      text: '',
      source: { docId: 'd', start: 4, end: 4 },
      now: NOW,
    })
    expect(empty.ok).toBe(false)
    if (!empty.ok) expect(empty.code).toBe('empty_selection')
    const spaces = saveFragment({
      kind: 'text',
      text: '   ',
      source: { docId: 'd', start: 4, end: 7 },
      now: NOW,
    })
    expect(spaces.ok).toBe(false)
    if (!spaces.ok) expect(spaces.code).toBe('empty_selection')
    // An ink region with no strokes is the same mistake with a pen.
    const ink = saveFragment({
      kind: 'ink',
      text: '',
      ink: [],
      source: { docId: 'd', start: 0, end: 0 },
      now: NOW,
    })
    expect(ink.ok).toBe(false)
    if (!ink.ok) expect(ink.code).toBe('empty_selection')
  })

  it('limit_5000_ok_5001_rejected', () => {
    const source = { docId: 'doc-1', start: 0, end: 5001 }
    const atLimit = saveFragment({ kind: 'text', text: 'a'.repeat(5000), source, now: NOW })
    expect(atLimit.ok).toBe(true)
    const over = saveFragment({ kind: 'text', text: 'a'.repeat(5001), source, now: NOW })
    expect(over.ok).toBe(false)
    if (!over.ok) expect(over.code).toBe('too_long')
    // Counted in characters: 5000 Arabic letters are 5000, not 10000 bytes.
    const arabic = saveFragment({ kind: 'text', text: 'م'.repeat(5000), source, now: NOW })
    expect(arabic.ok).toBe(true)
  })

  it('insert_at_caret_4', () => {
    const fragment = textFragment({ id: 'frag-XXXX', text: 'XXXX', source: undefined })
    const inserted = insertFragment('abcdefgh', 4, fragment)
    expect(inserted.ok).toBe(true)
    if (!inserted.ok) return
    expect(inserted.text).toBe('abcdXXXXefgh')
    expect(inserted.insertedFrom).toBe('frag-XXXX')
    expect(inserted.caretAfter).toBe(8)
    expect(inserted.mode).toBe('copy')
  })

  it('delete_used_in_3_confirms', () => {
    const notes: NoteRef[] = [
      { id: 'n1', title: 'Notes 1', fragmentIds: ['frag-1'] },
      { id: 'n2', title: 'Notes 2', fragmentIds: ['frag-1'] },
      { id: 'n3', title: 'Notes 3', fragmentIds: ['frag-1'] },
      { id: 'n4', title: 'Other', fragmentIds: ['frag-9'] },
    ]
    const usage = fragmentUsage('frag-1', notes)
    expect(usage.count).toBe(3)
    const plan = planDelete(usage)
    expect(plan.needsConfirm).toBe(true)
    expect(plan.messageKey).toBe('fragments.delete.confirmUsed')
    expect(plan.messageParams).toEqual({ count: 3 })
    expect(plan.undoSeconds).toBe(0)
    expect(plan.notes.map((n) => n.noteId)).toEqual(['n1', 'n2', 'n3'])
  })

  it('delete_unused_undo_10s', () => {
    const fragments = [textFragment()]
    const deleted = deleteFragment(fragments, 'frag-1', fragmentUsage('frag-1', []), NOW)
    expect(deleted.ok).toBe(true)
    if (!deleted.ok) return
    expect(deleted.plan.needsConfirm).toBe(false)
    expect(deleted.plan.messageKey).toBe('fragments.delete.done')
    expect(deleted.plan.undoSeconds).toBe(10)
    // The row is a tombstone, so the delete can reach the other devices.
    expect(deleted.fragments[0]!.deletedAt).toBe(NOW.toISOString())
    expect(searchFragments(deleted.fragments).items).toHaveLength(0)
    const undone = undoDelete(deleted.fragments, 'frag-1')
    expect(undone.ok).toBe(true)
    if (!undone.ok) return
    expect(searchFragments(undone.fragments).items).toHaveLength(1)
  })

  it('delete_keeps_inserted_text', () => {
    const fragment = textFragment()
    const inserted = insertFragment('start  end', 6, fragment)
    expect(inserted.ok).toBe(true)
    if (!inserted.ok) return
    const noteAfterInsert = inserted.text
    const deleted = deleteFragment([fragment], fragment.id, fragmentUsage(fragment.id, []), NOW)
    expect(deleted.ok).toBe(true)
    // The note holds its own copy: a deleted fragment is not a reason for a note
    // to lose a paragraph.
    expect(noteAfterInsert).toBe('start ab cd end')
    if (deleted.ok) expect(searchFragments(deleted.fragments).items).toHaveLength(0)
  })

  it('delete_wins_over_edit_on_sync', () => {
    const deletedAt = '2026-12-02T10:00:00.000Z'
    const local = textFragment({ deletedAt, updatedAt: deletedAt })
    const editedElsewhere = textFragment({
      text: 'ab cd edited',
      updatedAt: '2026-12-02T11:00:00.000Z',
    })
    const merged = mergeFragments([local], [editedElsewhere])
    expect(merged.fragments).toHaveLength(1)
    expect(merged.fragments[0]!.deletedAt).toBe(deletedAt)
    expect(merged.deleted).toBe(1)
    // And the other direction: a delete arriving from the other device wins too.
    const reverse = mergeFragments([editedElsewhere], [local])
    expect(reverse.fragments[0]!.deletedAt).toBe(deletedAt)
  })

  it('arabic_text_roundtrip', () => {
    const arabic = 'مرحبا بالعالم'
    const saved = saveFragment({
      kind: 'text',
      text: arabic,
      source: { docId: 'doc-ar', start: 0, end: arabic.length },
      now: NOW,
    })
    expect(saved.ok).toBe(true)
    if (!saved.ok) return
    expect(saved.fragment.text).toBe(arabic)
    const inserted = insertFragment('قبل وبعد', 4, saved.fragment)
    expect(inserted.ok).toBe(true)
    if (!inserted.ok) return
    // The caret is a code-unit offset like any text editor's: 4 is after the
    // space, so the excerpt lands there and the word after it keeps its place.
    expect(inserted.text).toBe(`قبل ${arabic}وبعد`)
    const json = exportFragments([saved.fragment], NOW)
    const imported = importFragments(json)
    expect(imported.ok).toBe(true)
    if (!imported.ok) return
    expect(imported.fragments[0]!.text).toBe(arabic)
    // Same string, same code points in the same order: no bidi marks added.
    expect([...imported.fragments[0]!.text].map((c) => c.codePointAt(0))).toEqual(
      [...arabic].map((c) => c.codePointAt(0)),
    )
  })
})

describe('FRG-001 to FRG-007 saving, searching, inserting and syncing', () => {
  it('a fragment needs a source, and an image does not', () => {
    const noSource = saveFragment({ kind: 'text', text: 'words', now: NOW })
    expect(noSource.ok).toBe(false)
    if (!noSource.ok) expect(noSource.code).toBe('missing_source')
    const image = saveFragment({ kind: 'image', text: '', source: undefined, now: NOW })
    expect(image.ok).toBe(true)
  })

  it('tags are folded, trimmed, deduplicated and capped', () => {
    expect(normalizeTags(['  Ahmed ', 'أحمد', 'ahmed', '', 'two  words'])).toEqual([
      'ahmed',
      'احمد',
      'two words',
    ])
    const tooMany = saveFragment({
      kind: 'text',
      text: 'words',
      source: { docId: 'd', start: 0, end: 5 },
      tags: Array.from({ length: 21 }, (_, i) => `tag${i}`),
      now: NOW,
    })
    expect(tooMany.ok).toBe(false)
    if (!tooMany.ok) expect(tooMany.code).toBe('too_many_tags')
  })

  it('a title defaults to the first line of the excerpt', () => {
    const saved = saveFragment({
      kind: 'text',
      text: 'The first line is the title\nand this is the rest',
      source: { docId: 'd', start: 0, end: 40 },
      now: NOW,
    })
    expect(saved.ok).toBe(true)
    if (saved.ok) expect(saved.fragment.title).toBe('The first line is the title')
  })

  it('search folds Arabic and filters by kind and tag', () => {
    const fragments: Fragment[] = [
      textFragment({
        id: 'a',
        title: 'أحمد في القاهرة',
        tags: ['سفر'],
        updatedAt: '2026-12-01T00:00:00.000Z',
      }),
      textFragment({
        id: 'b',
        text: 'another note',
        title: 'Another note',
        tags: ['work'],
        updatedAt: '2026-12-02T00:00:00.000Z',
      }),
      textFragment({
        id: 'c',
        kind: 'ink',
        text: '',
        title: 'Diagram',
        description: 'a box',
        tags: ['work'],
        updatedAt: '2026-11-30T00:00:00.000Z',
      }),
    ]
    expect(searchFragments(fragments, { query: 'احمد' }).items.map((i) => i.id)).toEqual(['a'])
    expect(searchFragments(fragments, { kinds: ['ink'] }).items.map((i) => i.id)).toEqual(['c'])
    expect(searchFragments(fragments, { tags: ['work'] }).items.map((i) => i.id)).toEqual([
      'b',
      'c',
    ])
    const view = searchFragments(fragments)
    expect(view.counts).toEqual({ all: 3, text: 2, image: 0, ink: 1 })
    expect(view.total).toBe(3)
    expect(view.matched).toBe(3)
    // Most recently saved first.
    expect(view.items.map((i) => i.id)).toEqual(['b', 'a', 'c'])
    expect(view.emptyKey).toBeUndefined()
  })

  it('the empty state says which kind of empty it is', () => {
    expect(searchFragments([]).emptyKey).toBe('fragments.library.empty')
    const fragments = [textFragment({ id: 'a' })]
    expect(searchFragments(fragments, { query: 'nothing like this' }).emptyKey).toBe(
      'fragments.library.noMatches',
    )
    // A tombstone is not a fragment, so a library of deleted rows is empty.
    expect(searchFragments([textFragment({ deletedAt: NOW.toISOString() })]).emptyKey).toBe(
      'fragments.library.empty',
    )
  })

  it('previews collapse whitespace and cut at a word', () => {
    const long = textFragment({ text: `${'word '.repeat(40)}` })
    const preview = previewOf(long, 40)
    expect(preview.length).toBeLessThanOrEqual(41)
    expect(preview.endsWith('…')).toBe(true)
    expect(preview.startsWith('word word')).toBe(true)
    expect(previewOf(textFragment({ text: 'a\n\n  b' }))).toBe('a b')
  })

  it('keyboard walk stops at the ends', () => {
    expect(moveSelection(-1, 'next', 3)).toBe(0)
    expect(moveSelection(0, 'previous', 3)).toBe(0)
    expect(moveSelection(2, 'next', 3)).toBe(2)
    expect(moveSelection(1, 'first', 3)).toBe(0)
    expect(moveSelection(1, 'last', 3)).toBe(2)
    expect(moveSelection(1, 'next', 0)).toBe(-1)
  })

  it('counts every kind, and the filter row lists them all', () => {
    const fragments = [textFragment({ id: 'a' }), textFragment({ id: 'b', kind: 'image' })]
    const counts = libraryCounts(fragments)
    expect(kindFilters(counts)).toEqual([
      { kind: 'all', count: 2 },
      { kind: 'text', count: 1 },
      { kind: 'image', count: 1 },
      { kind: 'ink', count: 0 },
    ])
    expect(
      tagCounts([textFragment({ tags: ['a', 'b'] }), textFragment({ id: 'x', tags: ['a'] })]),
    ).toEqual([
      { tag: 'a', count: 2 },
      { tag: 'b', count: 1 },
    ])
  })

  it('attribution names the title and the source', () => {
    const fragment = textFragment({
      title: 'Key idea',
      source: { docId: 'doc-1', start: 0, end: 5, location: 'p. 12' },
    })
    const inserted = insertFragment('note', 4, fragment, { attribution: true })
    expect(inserted.ok).toBe(true)
    if (!inserted.ok) return
    expect(inserted.text).toBe('noteab cd\n\nKey idea, p. 12')
    expect(inserted.attribution).toEqual({
      key: 'fragments.insert.attribution',
      params: { title: 'Key idea', source: 'p. 12' },
    })
  })

  it('a linked insert refreshes only when the old text is still there', () => {
    const fragment = textFragment()
    const inserted = insertFragment('note', 4, fragment, { mode: 'linked' })
    expect(inserted.ok).toBe(true)
    if (!inserted.ok) return
    expect(inserted.mode).toBe('linked')
    const changed = { ...fragment, text: 'ab cd, revised' }
    expect(refreshLinkedInsert(inserted.text, fragment.text, changed)).toBe('noteab cd, revised')
    // The user edited the excerpt in the note; replacing it would lose their work.
    expect(refreshLinkedInsert('note something else', fragment.text, changed)).toBeNull()
  })

  it('a caret never cuts a character in half', () => {
    // An emoji is two code units; a caret between them moves to the far side.
    const inserted = insertFragment('a😀b', 2, textFragment({ text: 'X' }))
    expect(inserted.ok).toBe(true)
    if (!inserted.ok) return
    expect(inserted.text).toBe('a😀Xb')
    expect(inserted.caretAfter).toBe(4)
  })

  it('a caret that is not a number is refused', () => {
    const inserted = insertFragment('abcdefgh', Number.NaN, textFragment())
    expect(inserted.ok).toBe(false)
    if (!inserted.ok) expect(inserted.code).toBe('invalid_caret')
    const clamped = insertFragment('abcdefgh', 99, textFragment())
    expect(clamped.ok).toBe(true)
    if (clamped.ok) expect(clamped.text).toBe('abcdefghab cd')
  })

  it('undoing a save drops the fragment', () => {
    const saved = saveFragment({
      kind: 'text',
      text: 'words',
      source: { docId: 'd', start: 0, end: 5 },
      now: NOW,
    })
    expect(saved.ok).toBe(true)
    if (!saved.ok) return
    const undone = undoSave([saved.fragment], saved.fragment.id)
    expect(undone.ok).toBe(true)
    if (undone.ok) expect(undone.fragments).toHaveLength(0)
    expect(undoSave([], 'nope').ok).toBe(false)
  })
})

describe('the keys the module returns exist in both locales', () => {
  it('every fragment message key resolves in English and Arabic', () => {
    const keys = [
      'fragments.library.empty',
      'fragments.library.noMatches',
      'fragments.library.count',
      'fragments.insert.attribution',
      'fragments.insert.attributionNoSource',
      'fragments.delete.confirmUsed',
      'fragments.delete.done',
      'fragments.delete.undo',
      'fragments.save.saved',
      'fragments.usage.title',
      'fragments.kind.text',
      'fragments.kind.image',
      'fragments.kind.ink',
      'fragments.formula.copy',
      'fragments.formula.spoken',
      'fragments.diagram.altRequired',
    ]
    for (const key of keys) {
      expect(CATALOGS.en[key], `en:${key}`).toBeTruthy()
      expect(CATALOGS.ar[key], `ar:${key}`).toBeTruthy()
    }
    // The keys the code can return are the ones listed here, so a new key cannot
    // ship without a translation.
    const view = searchFragments([])
    expect(keys).toContain(view.emptyKey)
    expect(keys).toContain(planDelete(fragmentUsage('frag-1', [])).messageKey)
    expect(keys).toContain(
      planDelete(fragmentUsage('frag-1', [{ id: 'n', title: 'N', fragmentIds: ['frag-1'] }]))
        .messageKey,
    )
  })
})

describe('FRG-004 formulas and FRG-005 diagrams', () => {
  it('a formula needs words as well as notation', () => {
    const noWords = formulaFragment({
      text: 'E = mc^2',
      description: '  ',
      source: { docId: 'd', start: 0, end: 8 },
      now: NOW,
    })
    expect(noWords.ok).toBe(false)
    if (!noWords.ok) expect(noWords.code).toBe('missing_description')
    const noText = formulaFragment({
      text: '',
      description: 'energy',
      source: { docId: 'd', start: 0, end: 1 },
      now: NOW,
    })
    expect(noText.ok).toBe(false)
    if (!noText.ok) expect(noText.code).toBe('missing_text')
    const saved = formulaFragment({
      text: 'E = mc^2',
      description: 'energy equals mass times the speed of light squared',
      note: 'الطاقة تساوي الكتلة في مربع سرعة الضوء',
      source: { docId: 'd', start: 0, end: 8 },
      now: NOW,
    })
    expect(saved.ok).toBe(true)
    if (!saved.ok) return
    expect(saved.fragment.description).toContain('speed of light')
    expect(saved.fragment.description).toContain('الطاقة')
    // Copy is the formula; speech is the description.
    expect(formulaCopyText(saved.fragment)).toBe('E = mc^2')
    expect(formulaSpokenText(saved.fragment)).toContain('energy equals mass')
    expect(formulaLooksRenderable('E = mc^2')).toBe(true)
    expect(formulaLooksRenderable('\\frac{a}{b}')).toBe(true)
    expect(formulaLooksRenderable('plain words')).toBe(false)
  })

  const stroke = (id: string, x: number, y: number): InkStroke => ({
    id,
    kind: 'pen',
    color: '#000',
    width: 2,
    points: [
      { x, y, p: 0.5, t: 0 },
      { x: x + 100, y: y + 50, p: 0.5, t: 10 },
    ],
  })

  it('a diagram needs alt text and at least one stroke', () => {
    const noAlt = diagramFragment({
      strokes: [stroke('s1', 0, 0)],
      altText: ' ',
      source: { docId: 'd', start: 0, end: 0 },
      now: NOW,
    })
    expect(noAlt.ok).toBe(false)
    if (!noAlt.ok) expect(noAlt.code).toBe('missing_alt_text')
    const noInk = diagramFragment({
      strokes: [],
      altText: 'a box',
      source: { docId: 'd', start: 0, end: 0 },
      now: NOW,
    })
    expect(noInk.ok).toBe(false)
    if (!noInk.ok) expect(noInk.code).toBe('empty_selection')
    const saved = diagramFragment({
      strokes: [stroke('s1', 0, 0), stroke('s2', 50, 25)],
      altText: 'two arrows pointing right',
      zoom: 12,
      source: { docId: 'd', start: 0, end: 0 },
      now: NOW,
    })
    expect(saved.ok).toBe(true)
    if (!saved.ok) return
    expect(saved.fragment.kind).toBe('ink')
    expect(saved.fragment.zoom).toBe(4)
    expect(saved.fragment.description).toBe('two arrows pointing right')
    const bounds = diagramBounds(saved.fragment)
    // Two strokes, the second 50 to the right, each padded by half its width.
    expect(bounds?.width).toBeCloseTo(152, 5)
    const exported = diagramExport(saved.fragment)
    expect(exported?.strokeCount).toBe(2)
    expect(exported?.altText).toBe('two arrows pointing right')
    expect(zoomTo(saved.fragment, 0.01).zoom).toBe(0.25)
  })
})

describe('FRG-006 sync and export', () => {
  it('a bundle round trips and skips rows it cannot read', () => {
    const fragments = [
      textFragment(),
      textFragment({ id: 'frag-2', title: 'Second', updatedAt: '2026-12-02T10:00:00.000Z' }),
    ]
    const json = exportFragments(fragments, NOW)
    const imported = importFragments(json)
    expect(imported.ok).toBe(true)
    if (!imported.ok) return
    expect(imported.fragments.map((f) => f.id)).toEqual(['frag-1', 'frag-2'])
    expect(imported.skipped).toBe(0)

    const broken = JSON.parse(json) as { fragments: unknown[] }
    broken.fragments.push({ id: 4, nope: true })
    const partial = importFragments(JSON.stringify(broken))
    expect(partial.ok).toBe(true)
    if (partial.ok) {
      expect(partial.fragments).toHaveLength(2)
      expect(partial.skipped).toBe(1)
    }
    expect(importFragments('not json').ok).toBe(false)
    expect(importFragments(JSON.stringify({ format: 99, fragments: [] })).ok).toBe(false)
  })

  it('the later edit wins and is reported as a conflict', () => {
    const local = textFragment({ updatedAt: '2026-12-02T09:00:00.000Z' })
    const remote = textFragment({ text: 'newer text', updatedAt: '2026-12-02T12:00:00.000Z' })
    const merged = mergeFragments([local], [remote])
    expect(merged.fragments[0]!.text).toBe('newer text')
    expect(merged.conflicts).toEqual(['frag-1'])
    // Same timestamp: local stays and it is not a conflict.
    const tie = mergeFragments([local], [{ ...local, text: 'same time' }])
    expect(tie.fragments[0]!.text).toBe('ab cd')
    expect(tie.conflicts).toEqual([])
  })

  it('a record key is stable under Arabic folding', () => {
    expect(fragmentRecordKey(textFragment({ title: 'أحمد' }))).toBe(
      fragmentRecordKey(textFragment({ title: 'احمد' })),
    )
    expect(fragmentRecordKey(textFragment({ kind: 'ink', title: 'Diagram' }))).toBe(
      'fragment:ink:diagram',
    )
  })
})
