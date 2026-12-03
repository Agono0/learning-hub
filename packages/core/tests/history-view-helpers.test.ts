/**
 * The two pure view helpers the history panel was missing: the first three changed blocks of a list
 * row (HIS-021 rule 1) and the export of a version without restoring it (HIS-027 rule 5).
 */
import { describe, expect, it } from 'vitest'
import { textToRuns } from '../src/blocks/text'
import {
  LIST_PREVIEW_BLOCKS,
  exportSlug,
  exportVersion,
  listPreview,
  type StoredBlock,
  type VersionDiff,
} from '../src/history/index'

const block = (id: string, text: string): StoredBlock => ({
  id,
  pageId: 'p',
  parentId: null,
  type: 'paragraph',
  props: {},
  text: textToRuns(text),
  position: '1',
  createdAt: 1,
  updatedAt: 1,
  deletedAt: null,
})

const diff: VersionDiff = {
  added: [{ id: 'a1', type: 'paragraph', after: 'added one' }],
  removed: [{ id: 'r1', type: 'paragraph', before: 'removed one' }],
  changed: [
    { id: 'c1', type: 'paragraph', before: 'old', after: 'new' },
    { id: 'c2', type: 'paragraph', before: 'old two', after: 'new two' },
    { id: 'c3', type: 'paragraph', before: 'old three', after: 'new three' },
  ],
  moved: [{ id: 'm1', type: 'paragraph', after: 'moved' }],
  unchanged: 9,
}

describe('listPreview (HIS-021 rule 1)', () => {
  it('shows the first three changed blocks and counts the rest', () => {
    const { entries, more } = listPreview(diff)
    expect(LIST_PREVIEW_BLOCKS).toBe(3)
    expect(entries.map((e) => [e.kind, e.id, e.text])).toEqual([
      ['added', 'a1', 'added one'],
      ['removed', 'r1', 'removed one'],
      ['changed', 'c1', 'new'],
    ])
    expect(more).toBe(3)
  })

  it('says nothing more when the change is small', () => {
    const small: VersionDiff = {
      ...diff,
      added: [],
      removed: [],
      moved: [],
      changed: [diff.changed[0]!],
    }
    expect(listPreview(small)).toEqual({
      entries: [{ kind: 'changed', id: 'c1', type: 'paragraph', text: 'new' }],
      more: 0,
    })
  })

  it('falls back to the old text when a changed block has no new text', () => {
    const blank: VersionDiff = {
      ...diff,
      added: [],
      removed: [],
      moved: [],
      changed: [{ id: 'c9', type: 'paragraph', before: 'only old' }],
    }
    expect(listPreview(blank).entries[0]!.text).toBe('only old')
  })
})

describe('exportVersion (HIS-027 rule 5)', () => {
  const input = {
    pageId: 'page-1',
    title: 'Sprint Notes / Q4',
    version: 7,
    createdAt: Date.UTC(2026, 11, 2, 9, 0, 0),
    name: 'Before the rewrite',
    markdown: '# Sprint Notes\n\nBody.',
    blocks: [block('b1', 'Body.')],
    props: { icon: null },
  }

  it('slugs a title into a filename that survives every filesystem', () => {
    expect(exportSlug('Sprint Notes / Q4')).toBe('sprint-notes-q4')
    expect(exportSlug('  ...  ')).toBe('page')
    expect(exportSlug('مَرْحَبًا')).toBe('مرحبا')
  })

  it('exports Markdown without touching the page', () => {
    const file = exportVersion(input, 'markdown')
    expect(file.filename).toBe('sprint-notes-q4-v7.md')
    expect(file.contentType).toContain('text/markdown')
    expect(file.body).toBe(input.markdown)
  })

  it('exports JSON with the version, its props and its blocks', () => {
    const file = exportVersion(input, 'json')
    expect(file.filename).toBe('sprint-notes-q4-v7.json')
    expect(file.contentType).toContain('application/json')
    const parsed = JSON.parse(file.body)
    expect(parsed.page).toEqual({ id: 'page-1', title: 'Sprint Notes / Q4' })
    expect(parsed.version).toEqual({
      number: 7,
      createdAt: '2026-12-02T09:00:00.000Z',
      name: 'Before the rewrite',
    })
    expect(parsed.blocks).toHaveLength(1)
    expect(parsed.markdown).toContain('Body.')
  })
})
