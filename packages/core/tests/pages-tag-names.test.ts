import { describe, expect, it } from 'vitest'
import {
  TAG_NAME_MAX,
  addTagName,
  filterTags,
  isCleanupCandidate,
  planTagRename,
  shouldVirtualizeTagList,
  sortTags,
  tagListMode,
  tagNameKey,
  tagNameLength,
  validateTagName,
  visibleTagRow,
  type TagRow,
} from '../src/pages'

describe('tag name validation (PGS-361)', () => {
  it('accepts letters, digits, hyphen, underscore and nesting', () => {
    const v = validateTagName('project/alpha_2-x')
    expect(v.ok).toBe(true)
  })
  it('accepts Arabic and emoji, emoji counts as one', () => {
    expect(validateTagName('مراجعة').ok).toBe(true)
    expect(validateTagName('🔥').ok).toBe(true)
    expect(tagNameLength('🔥🔥')).toBe(2)
    expect(validateTagName('🔥'.repeat(TAG_NAME_MAX)).ok).toBe(true)
    expect(validateTagName('🔥'.repeat(TAG_NAME_MAX + 1))).toEqual({
      ok: false,
      problem: 'too-long',
    })
  })
  it('refuses empty, digits only and edge or double slashes', () => {
    expect(validateTagName('  ')).toEqual({ ok: false, problem: 'empty' })
    expect(validateTagName('2024')).toEqual({ ok: false, problem: 'digits-only' })
    expect(validateTagName('12/34')).toEqual({ ok: false, problem: 'digits-only' })
    expect(validateTagName('/a')).toEqual({ ok: false, problem: 'edge-slash' })
    expect(validateTagName('a/')).toEqual({ ok: false, problem: 'edge-slash' })
    expect(validateTagName('a//b')).toEqual({ ok: false, problem: 'double-slash' })
  })
  it('names the offending character', () => {
    expect(validateTagName('a.b')).toEqual({ ok: false, problem: 'bad-char', detail: '.' })
    expect(validateTagName('a\u0001b').ok).toBe(false)
  })
  it('turns spaces into hyphens in the manager', () => {
    const v = validateTagName('my  big tag')
    expect(v).toMatchObject({ ok: true, name: 'my-big-tag' })
  })
  it('strips a leading hash', () => {
    expect(validateTagName('#idea')).toMatchObject({ ok: true, name: 'idea' })
  })
})

describe('tag key normalization', () => {
  it('folds case, diacritics and tatweel', () => {
    expect(tagNameKey('Ｒead')).toBe('read')
    expect(tagNameKey('مَدْرَسَة')).toBe(tagNameKey('مدرسة'))
    expect(tagNameKey('كـتـاب')).toBe(tagNameKey('كتاب'))
  })
  it('reuses an equal key on add and keeps the first spelling', () => {
    expect(addTagName('Math', ['math'])).toEqual({ kind: 'reused', name: 'math' })
    expect(addTagName('كِتاب', ['كتاب'])).toEqual({ kind: 'reused', name: 'كتاب' })
    expect(addTagName('new', ['math'])).toEqual({ kind: 'created', name: 'new' })
    expect(addTagName('9', ['math'])).toMatchObject({ kind: 'refused', problem: 'digits-only' })
  })
  it('offers a merge when a rename hits another tag', () => {
    expect(planTagRename('a', 'B', ['a', 'b'])).toEqual({ kind: 'merge', into: 'b' })
    expect(planTagRename('a', 'A', ['a', 'b'])).toEqual({ kind: 'rename', name: 'A' })
    expect(planTagRename('a', '/x', ['a'])).toMatchObject({ kind: 'refused' })
  })
})

const rows: TagRow[] = [
  { name: 'beta', pages: 2, items: 0, lastUsedAt: 5 },
  { name: 'Alpha', pages: 1, items: 4, lastUsedAt: 9 },
  { name: 'alpine', pages: 0, items: 0, lastUsedAt: 0 },
  { name: 'zeta-alp', pages: 3, items: 0, lastUsedAt: 1 },
]

describe('tag list (PGS-360)', () => {
  it('sorts by name with case folding, count and last used', () => {
    expect(sortTags(rows).map((r) => r.name)).toEqual(['Alpha', 'alpine', 'beta', 'zeta-alp'])
    expect(sortTags(rows, 'count').map((r) => r.name)).toEqual([
      'Alpha',
      'zeta-alp',
      'beta',
      'alpine',
    ])
    expect(sortTags(rows, 'last-used').map((r) => r.name)).toEqual([
      'Alpha',
      'beta',
      'zeta-alp',
      'alpine',
    ])
  })
  it('filters prefix first then substring', () => {
    expect(filterTags(rows, 'alp').map((r) => r.name)).toEqual(['Alpha', 'alpine', 'zeta-alp'])
    expect(filterTags(rows, '  ')).toHaveLength(4)
    expect(filterTags(rows, 'nomatch')).toEqual([])
  })
  it('flags zero use tags for cleanup', () => {
    expect(rows.filter(isCleanupCandidate).map((r) => r.name)).toEqual(['alpine'])
  })
  it('virtualizes above 200 rows and gates actions by rights', () => {
    expect(shouldVirtualizeTagList(200)).toBe(false)
    expect(shouldVirtualizeTagList(201)).toBe(true)
    expect(tagListMode(true)).toBe('manage')
    expect(tagListMode(false)).toBe('read-only')
  })
  it('counts only readable pages for a viewer', () => {
    const r = visibleTagRow(rows[0]!, ['p1', 'p2'], (id) => id === 'p1')
    expect(r.pages).toBe(1)
  })
})
