import { describe, expect, it } from 'vitest'
import {
  authorDisplay,
  authorLabel,
  canDeleteNamedVersion,
  canRenameVersion,
  canRestorePage,
  changeMarks,
  groupByDay,
  isCurrent,
  isNoChange,
  needsWorker,
  pageOfVersions,
  propertyChanges,
  restoreImpact,
  restorePosition,
  stepChange,
  summaryFor,
  validateVersionName,
  versionListRight,
  type VersionRow,
} from '../src/history/list-view'
import { diffVersions } from '../src/history/diff'

const row = (version: number, createdAt: number, extra: Partial<VersionRow> = {}): VersionRow => ({
  version,
  createdAt,
  reason: 'save',
  authors: ['a'],
  changedBlocks: 1,
  ...extra,
})

describe('version list', () => {
  it('groups by the viewer day, newest first, with counts', () => {
    const day = (t: number) => (t < 100 ? '2026-01-01' : '2026-01-02')
    const g = groupByDay([row(1, 10), row(2, 20), row(3, 150)], day)
    expect(g.map((x) => [x.day, x.count])).toEqual([
      ['2026-01-02', 1],
      ['2026-01-01', 2],
    ])
    expect(g[1]!.rows.map((r) => r.version)).toEqual([2, 1])
  })
  it('pages by 30', () => {
    const rows = Array.from({ length: 65 }, (_, i) => i)
    expect(pageOfVersions(rows, 0)).toMatchObject({ hasMore: true })
    expect(pageOfVersions(rows, 0).rows).toHaveLength(30)
    expect(pageOfVersions(rows, 30).rows).toHaveLength(60)
    expect(pageOfVersions(rows, 60).hasMore).toBe(false)
  })
  it('labels current and gates rights', () => {
    expect(isCurrent(5, 5)).toBe(true)
    expect(isCurrent(4, 5)).toBe(false)
    expect(versionListRight('view')).toBe('none')
    expect(versionListRight('comment')).toBe('read')
    expect(versionListRight('edit')).toBe('restore')
  })
  it('summarizes from a fixed catalog', () => {
    expect(summaryFor(row(1, 0, { changedBlocks: 4 }))).toEqual({
      key: 'history.summary.blocks-changed',
      count: 4,
    })
    expect(summaryFor(row(1, 0, { name: 'Draft 1' })).key).toBe('history.summary.named')
    expect(summaryFor(row(1, 0, { reason: 'restore' })).key).toBe('history.summary.restored')
  })
})

describe('authors', () => {
  it('caps at three with overflow and tooltip rest', () => {
    expect(authorDisplay(['a', 'b', 'c', 'd', 'e', 'a'])).toEqual({
      shown: ['a', 'b', 'c'],
      overflow: 2,
      rest: ['d', 'e'],
    })
    expect(authorDisplay([]).overflow).toBe(0)
  })
  it('labels guests, removed people, sources and hidden names', () => {
    expect(authorLabel({ kind: 'guest', name: 'Sam', viewerMaySeeGuest: true }).text).toBe(
      'Guest Sam',
    )
    expect(authorLabel({ kind: 'guest', name: 'Sam' }).text).toBe('Guest')
    expect(authorLabel({ kind: 'removed', name: 'Old' })).toMatchObject({
      muted: true,
      text: 'Old',
    })
    expect(authorLabel({ kind: 'source', name: 'Import' }).kind).toBe('source')
    expect(authorLabel({ kind: 'person', name: 'Ann', hideName: true }).text).toBe('Someone')
  })
})

const b = (id: string, text: string, position = id) => ({
  id,
  type: 'paragraph',
  position,
  text: [{ type: 'text', text }],
})

describe('compare view', () => {
  const older = [b('1', 'one'), b('2', 'two'), b('3', 'three')] as never[]
  const newer = [b('1', 'one'), b('2', 'TWO'), b('4', 'four')] as never[]
  const diff = diffVersions(older, newer)
  it('marks changes with a text label in document order', () => {
    const marks = changeMarks(diff, ['1', '2', '4'])
    expect(marks.map((m) => `${m.id}:${m.label}`)).toEqual(['2:Changed', '4:Added', '3:Removed'])
    expect(restoreImpact(diff)).toBe(3)
    expect(isNoChange(diff)).toBe(false)
    expect(isNoChange(diffVersions(older, older))).toBe(true)
  })
  it('steps with wrap and a position label', () => {
    expect(stepChange(-1, 3, 'next')).toEqual({ index: 0, label: '1 of 3', wrapped: false })
    expect(stepChange(2, 3, 'next')).toEqual({ index: 0, label: '1 of 3', wrapped: true })
    expect(stepChange(0, 3, 'previous')).toEqual({ index: 2, label: '3 of 3', wrapped: true })
    expect(stepChange(0, 0, 'next').label).toBe('0 of 0')
  })
  it('lists property changes before the body', () => {
    expect(
      propertyChanges({ title: 'a', icon: 'x' }, { title: 'b', icon: 'x', cover: 'c' }),
    ).toEqual([
      { key: 'cover', before: undefined, after: 'c' },
      { key: 'title', before: 'a', after: 'b' },
    ])
  })
  it('uses a worker for large size gaps', () => {
    expect(needsWorker(10, 20)).toBe(false)
    expect(needsWorker(10, 1100)).toBe(true)
  })
})

describe('restore', () => {
  it('refuses without rights, on a locked page, for a gone or current version', () => {
    const ok = { canEdit: true, locked: false, versionExists: true, isCurrent: false }
    expect(canRestorePage(ok)).toEqual({ ok: true })
    expect(canRestorePage({ ...ok, canEdit: false })).toEqual({
      ok: false,
      reason: 'no-edit-right',
    })
    expect(canRestorePage({ ...ok, locked: true })).toEqual({ ok: false, reason: 'page-locked' })
    expect(canRestorePage({ ...ok, versionExists: false })).toEqual({
      ok: false,
      reason: 'version-gone',
    })
    expect(canRestorePage({ ...ok, isCurrent: true })).toEqual({ ok: false, reason: 'is-current' })
  })
  it('puts a deleted block after its old previous sibling, else before the next, else at the end', () => {
    const old = [b('1', 'a'), b('2', 'b'), b('3', 'c')] as never[]
    expect(restorePosition(old, [b('1', 'a'), b('3', 'c')] as never[], '2')).toEqual({
      parentId: null,
      afterId: '1',
      atEnd: false,
    })
    expect(restorePosition(old, [b('3', 'c')] as never[], '2')).toEqual({
      parentId: null,
      afterId: null,
      atEnd: false,
    })
    expect(restorePosition(old, [] as never[], '2')).toEqual({
      parentId: null,
      afterId: null,
      atEnd: true,
    })
    expect(restorePosition(old, [] as never[], 'zzz').atEnd).toBe(true)
  })
})

describe('named versions', () => {
  it('validates name and note lengths in characters', () => {
    expect(validateVersionName('')).toEqual({ ok: false, problem: 'empty' })
    expect(validateVersionName('x'.repeat(81))).toEqual({ ok: false, problem: 'name-too-long' })
    expect(validateVersionName('ok', 'n'.repeat(501))).toEqual({
      ok: false,
      problem: 'note-too-long',
    })
    expect(validateVersionName('مسودة', 'ملاحظة')).toEqual({ ok: true })
  })
  it('limits rename and delete', () => {
    expect(canRenameVersion(true, false)).toBe(true)
    expect(canRenameVersion(false, false)).toBe(false)
    expect(canDeleteNamedVersion(false)).toBe(false)
  })
})
