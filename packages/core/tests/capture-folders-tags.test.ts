/** Folders and tag management for captures (spec 17.26, MSC-003 to MSC-005). */
import { describe, expect, it } from 'vitest'
import {
  MAX_FOLDER_DEPTH,
  MAX_TAGS_PER_CAPTURE,
  buildFolderTree,
  normalizeFolder,
  normalizeCaptureTag,
  planFolderDissolve,
  planFolderMove,
  planTagMerge,
  planTagRemove,
  planCaptureTagRename,
  tagCounts,
  tagKey,
  undoTagPlan,
  type TaggedCapture,
} from '../src/capture/folders-tags'

const cap = (id: number, tags: string[], folder?: string | null): TaggedCapture => ({
  id,
  tags,
  folder,
})

describe('normalizeCaptureTag', () => {
  it('trims, collapses spaces and drops leading hashes', () => {
    expect(normalizeCaptureTag('  ##Cell   biology ')).toEqual({ ok: true, tag: 'Cell biology' })
  })
  it('refuses empty, over-long and separator tags', () => {
    expect(normalizeCaptureTag(' # ')).toEqual({ ok: false, error: 'empty' })
    expect(normalizeCaptureTag('x'.repeat(41))).toEqual({ ok: false, error: 'too-long' })
    expect(normalizeCaptureTag('a,b')).toEqual({ ok: false, error: 'has-separator' })
  })
  it('keys Arabic and Latin case-insensitively', () => {
    expect(tagKey('Bio')).toBe(tagKey('BIO'))
    expect(tagKey('أحياء')).toBe(tagKey('أحياء'))
  })
})

describe('tagCounts', () => {
  it('counts a capture once per tag key and picks the commonest spelling', () => {
    const r = tagCounts([cap(1, ['Bio', 'bio']), cap(2, ['bio']), cap(3, ['bio', 'chem'])])
    expect(r).toEqual([
      { tag: 'bio', count: 3 },
      { tag: 'chem', count: 1 },
    ])
  })
})

describe('planCaptureTagRename (MSC-003)', () => {
  it('rewrites every capture that has the tag', () => {
    const r = planCaptureTagRename([cap(1, ['a', 'b']), cap(2, ['c']), cap(3, ['A'])], 'a', 'alpha')
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.plan.writes).toEqual([
      { id: 1, before: ['a', 'b'], after: ['alpha', 'b'] },
      { id: 3, before: ['A'], after: ['alpha'] },
    ])
  })
  it('collapses duplicates when the target already exists', () => {
    const r = planCaptureTagRename([cap(1, ['a', 'b'])], 'a', 'b')
    expect(r.ok && r.plan.writes[0]!.after).toEqual(['b'])
  })
  it('allows a case-only rename and refuses a no-op', () => {
    expect(planCaptureTagRename([cap(1, ['bio'])], 'bio', 'Bio').ok).toBe(true)
    expect(planCaptureTagRename([cap(1, ['bio'])], 'bio', 'bio')).toEqual({
      ok: false,
      error: 'same-tag',
    })
  })
  it('refuses an unknown tag, a bad target and a tag overflow', () => {
    expect(planCaptureTagRename([cap(1, ['x'])], 'y', 'z')).toEqual({
      ok: false,
      error: 'not-found',
    })
    expect(planCaptureTagRename([cap(1, ['x'])], 'x', '')).toEqual({ ok: false, error: 'empty' })
    const full = Array.from({ length: MAX_TAGS_PER_CAPTURE + 1 }, (_, i) => `t${i}`)
    expect(planCaptureTagRename([cap(1, full)], 't0', 'renamed')).toEqual({
      ok: false,
      error: 'too-many-tags',
    })
  })
})

describe('planTagMerge', () => {
  it('merges several tags into one and skips captures that would not change', () => {
    const r = planTagMerge(
      [cap(1, ['x', 'y']), cap(2, ['z']), cap(3, ['into'])],
      ['x', 'y'],
      'into',
    )
    expect(r.ok && r.plan.writes).toEqual([{ id: 1, before: ['x', 'y'], after: ['into'] }])
  })
  it('refuses with no usable source', () => {
    expect(planTagMerge([cap(1, ['x'])], [' ', ''], 'into')).toEqual({
      ok: false,
      error: 'not-found',
    })
  })
})

describe('planTagRemove and undo (MSC-003 rule 5)', () => {
  it('removes only the tag and undo restores it', () => {
    const plan = planTagRemove([cap(1, ['a', 'b']), cap(2, ['b'])], 'B')
    expect(plan.affected).toBe(2)
    expect(plan.writes[0]!.after).toEqual(['a'])
    const undo = undoTagPlan(plan)
    expect(undo[0]).toEqual({ id: 1, before: ['a'], after: ['a', 'b'] })
  })
})

describe('folders (MSC-004)', () => {
  it('normalizes a path and refuses bad ones', () => {
    expect(normalizeFolder(' bio / unit 1 //week  2 ')).toEqual({
      ok: true,
      path: 'bio/unit 1/week 2',
    })
    expect(normalizeFolder('/ /')).toEqual({ ok: false, error: 'empty' })
    expect(normalizeFolder('a/../b')).toEqual({ ok: false, error: 'bad-name' })
    expect(normalizeFolder('x'.repeat(61))).toEqual({ ok: false, error: 'name-too-long' })
    expect(
      normalizeFolder(
        Array(MAX_FOLDER_DEPTH + 1)
          .fill('a')
          .join('/'),
      ),
    ).toEqual({
      ok: false,
      error: 'too-deep',
    })
  })
  it('builds a sorted tree with direct and total counts and an unfiled count', () => {
    const { root, unfiled } = buildFolderTree([
      cap(1, [], 'bio/unit 1'),
      cap(2, [], 'bio'),
      cap(3, [], 'bio/unit 1'),
      cap(4, [], 'art'),
      cap(5, [], null),
      cap(6, [], '..'),
    ])
    expect(unfiled).toBe(2)
    expect(root.map((n) => n.name)).toEqual(['art', 'bio'])
    const bio = root[1]!
    expect(bio.count).toBe(1)
    expect(bio.total).toBe(3)
    expect(bio.children[0]).toMatchObject({ path: 'bio/unit 1', count: 2, total: 2 })
  })
  it('moves a folder with its subfolders', () => {
    const r = planFolderMove(
      [cap(1, [], 'bio/u1'), cap(2, [], 'bio'), cap(3, [], 'bio2')],
      'bio',
      'science/bio',
    )
    expect(r.ok && r.writes).toEqual([
      { id: 1, before: 'bio/u1', after: 'science/bio/u1' },
      { id: 2, before: 'bio', after: 'science/bio' },
    ])
  })
  it('refuses a move into itself, onto itself, and of an empty folder', () => {
    expect(planFolderMove([cap(1, [], 'a')], 'a', 'a/b')).toEqual({
      ok: false,
      error: 'into-itself',
    })
    expect(planFolderMove([cap(1, [], 'a')], 'a', 'a')).toEqual({ ok: false, error: 'not-found' })
    expect(planFolderMove([cap(1, [], 'a')], 'nope', 'b')).toEqual({
      ok: false,
      error: 'not-found',
    })
  })
  it('refuses a move that would exceed the depth cap', () => {
    const deep = Array(MAX_FOLDER_DEPTH).fill('d').join('/')
    expect(
      planFolderMove([cap(1, [], `a/${deep.split('/').slice(1).join('/')}`)], 'a', 'x/y'),
    ).toMatchObject({
      ok: false,
      error: 'too-deep',
    })
  })
  it('dissolving a folder unfiles captures and never deletes them', () => {
    const w = planFolderDissolve([cap(1, [], 'a'), cap(2, [], 'a/b'), cap(3, [], 'c')], 'a')
    expect(w).toEqual([
      { id: 1, before: 'a', after: null },
      { id: 2, before: 'a/b', after: null },
    ])
    expect(planFolderDissolve([cap(1, [], 'a')], '')).toEqual([])
  })
})
