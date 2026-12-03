/**
 * Wiki paths and namespaces (spec 05.43 KNW-560, KNW-561): the separator, the
 * six segment cap, the segment and title limits, the doubled-slash escape, the
 * case-insensitive comparison, the rename moving the path, and the namespace
 * listing that puts direct children first with the deeper ones collapsed.
 */
import { describe, expect, it } from 'vitest'
import {
  isNotePath,
  joinNotePath,
  listNamespace,
  NotePathError,
  notePathKey,
  parentNotePath,
  parseNotePath,
  PATH_MAX_LENGTH,
  PATH_MAX_SEGMENTS,
  PATH_SEGMENT_MAX_LENGTH,
  renameNotePath,
  sameNotePath,
  splitNotePath,
} from '../src/knowledge/paths'

const problem = (fn: () => unknown): string => {
  try {
    fn()
  } catch (err) {
    if (err instanceof NotePathError) return err.problem
    throw err
  }
  throw new Error('expected a NotePathError')
}

describe('parseNotePath', () => {
  it('splits a slash title into a namespace and a name', () => {
    const parsed = parseNotePath('projects/alpha/plan')
    expect(parsed.segments).toEqual(['projects', 'alpha', 'plan'])
    expect(parsed.path).toBe('projects/alpha/plan')
    expect(parsed.name).toBe('plan')
    expect(parsed.namespace).toBe('projects/alpha')
    expect(parseNotePath('solo').namespace).toBeNull()
  })

  it('trims segments and keeps their case', () => {
    const parsed = parseNotePath('  Projects / Alpha  ')
    expect(parsed.segments).toEqual(['Projects', 'Alpha'])
    expect(parsed.path).toBe('Projects/Alpha')
  })

  it('refuses an empty path, an empty segment, seven segments and a long segment', () => {
    expect(problem(() => parseNotePath(''))).toBe('empty-path')
    expect(problem(() => parseNotePath('/projects'))).toBe('empty-segment')
    expect(problem(() => parseNotePath('projects/'))).toBe('empty-segment')
    expect(problem(() => parseNotePath('a/b/c/d/e/f/g'))).toBe('too-many-segments')
    expect(PATH_MAX_SEGMENTS).toBe(6)
    expect(problem(() => parseNotePath('x'.repeat(PATH_SEGMENT_MAX_LENGTH + 1)))).toBe(
      'segment-too-long',
    )
    expect(problem(() => parseNotePath('y'.repeat(PATH_MAX_LENGTH + 1)))).toBe('path-too-long')
  })

  it('keeps a literal slash written as two slashes, and round-trips it', () => {
    expect(splitNotePath('reading//and//writing/plan')).toEqual(['reading/and/writing', 'plan'])
    const parsed = parseNotePath('reading//and//writing/plan')
    expect(parsed.segments).toEqual(['reading/and/writing', 'plan'])
    expect(parsed.path).toBe('reading//and//writing/plan')
    expect(parseNotePath(parsed.path).path).toBe(parsed.path)
  })

  it('accepts six segments and rejects a seventh', () => {
    expect(parseNotePath('a/b/c/d/e/f').segments).toHaveLength(6)
    expect(problem(() => parseNotePath('a/b/c/d/e/f/g'))).toBe('too-many-segments')
  })

  it('answers whether a title is a path without throwing', () => {
    expect(isNotePath('projects/plan')).toBe(true)
    // Two slashes are the escape for a literal slash, so this is a valid path.
    expect(isNotePath('projects//plan')).toBe(true)
    expect(isNotePath('')).toBe(false)
  })
})

describe('comparison and joining', () => {
  it('compares case insensitively while keeping the written case', () => {
    expect(sameNotePath('Projects/Alpha', 'projects/alpha')).toBe(true)
    expect(notePathKey('Projects/Alpha')).toBe(notePathKey('projects/alpha'))
    expect(sameNotePath('projects/alpha', 'projects/beta')).toBe(false)
    expect(parseNotePath('Projects/Alpha').path).toBe('Projects/Alpha')
  })

  it('does not let a literal slash collide with the separator', () => {
    expect(sameNotePath('a//b', 'a/b')).toBe(false)
  })

  it('joins segments canonically and finds the parent', () => {
    expect(joinNotePath(['projects', 'alpha', 'plan'])).toBe('projects/alpha/plan')
    expect(parentNotePath('projects/alpha/plan')).toBe('projects/alpha')
    expect(parentNotePath('solo')).toBeNull()
  })
})

describe('renameNotePath', () => {
  it('moves the whole path when the last segment is renamed', () => {
    expect(renameNotePath('projects/alpha/plan', 'roadmap')).toBe('projects/alpha/roadmap')
  })

  it('replaces the namespace when a path is given', () => {
    expect(renameNotePath('projects/alpha/plan', 'archive/old/plan')).toBe('archive/old/plan')
  })

  it('validates the new name like any title', () => {
    expect(problem(() => renameNotePath('projects/alpha/plan', ''))).toBe('empty-path')
  })
})

describe('listNamespace', () => {
  const notes = [
    { title: 'projects' },
    { title: 'projects/alpha', count: 3 },
    { title: 'projects/beta', count: 1 },
    { title: 'projects/alpha/plan' },
    { title: 'projects/alpha/notes/deep' },
    { title: 'other', count: 9 },
  ]

  it('lists direct children first, then the deeper ones collapsed', () => {
    const listing = listNamespace('projects', notes)
    expect(listing.direct.map((n) => n.title)).toEqual(['projects/alpha', 'projects/beta'])
    expect(listing.deeper.map((n) => n.title)).toEqual([
      'projects/alpha/notes/deep',
      'projects/alpha/plan',
    ])
    expect(listing.virtual).toBe(false)
  })

  it('marks a namespace no note claims as virtual and keeps its children', () => {
    const listing = listNamespace('archive', notes)
    expect(listing.virtual).toBe(true)
    expect(listing.direct).toEqual([])
    const withChild = listNamespace('archive', [{ title: 'archive/old' }])
    expect(withChild.virtual).toBe(true)
    expect(withChild.direct.map((n) => n.title)).toEqual(['archive/old'])
  })

  it('sorts by title or by update time, and matches a namespace case insensitively', () => {
    const byTitle = listNamespace('Projects', notes)
    expect(byTitle.path).toBe('Projects')
    expect(byTitle.direct.map((n) => n.title)).toEqual(['projects/alpha', 'projects/beta'])
    const byUpdated = listNamespace(
      'projects',
      [
        { title: 'projects/old', updatedAt: 1 },
        { title: 'projects/new', updatedAt: 9 },
      ],
      'updated',
    )
    expect(byUpdated.direct.map((n) => n.title)).toEqual(['projects/new', 'projects/old'])
  })

  it('lists the top level as the notes that sit in no namespace', () => {
    const listing = listNamespace('', notes)
    expect(listing.direct.map((n) => n.title)).toEqual(['other', 'projects'])
    expect(listing.deeper).toHaveLength(4)
    expect(listing.virtual).toBe(false)
  })
})
