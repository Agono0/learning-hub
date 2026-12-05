/** Workspace review and licensing for library items (MKT-502, MKT-503). */
import { describe, expect, it } from 'vitest'
import {
  LIBRARY_COLUMNS,
  LIBRARY_PAGE_SIZE,
  REASON_MIN_CHARS,
  adminMayEdit,
  auditEntry,
  authorLicenseChoice,
  leavingMember,
  page,
  pageCount,
  restore,
  sortLibrary,
  toCsv,
  unpublish,
  unpublishEffect,
  workspaceDefaultLicense,
  type LibraryItem,
} from '../src/online/library-governance'

const item: LibraryItem = {
  id: 'calm-exams',
  name: 'Calm for exams',
  authorHandle: '@ahmed',
  version: 2,
  installCount: 14,
  contrast: 'pass',
  state: 'listed',
  license: 'CC-BY-4.0',
}

describe('admin list', () => {
  it('sorts by a column and back again', () => {
    const items = [item, { ...item, id: 'z', name: 'Zebra', installCount: 2 }]
    expect(sortLibrary(items, 'name').map((entry) => entry.id)).toEqual(['calm-exams', 'z'])
    expect(sortLibrary(items, 'installCount', true).map((entry) => entry.id)).toEqual([
      'calm-exams',
      'z',
    ])
  })

  it('paginates at fifty', () => {
    const many = Array.from({ length: LIBRARY_PAGE_SIZE + 5 }, (_, index) => ({
      ...item,
      id: `i-${index}`,
    }))
    expect(pageCount(many)).toBe(2)
    expect(page(many, 0)).toHaveLength(LIBRARY_PAGE_SIZE)
    expect(page(many, 1)).toHaveLength(5)
  })
})

describe('unpublish and restore', () => {
  it('requires a reason', () => {
    expect(unpublish(item, '  ').problem).toBe('reason_required')
    expect(unpublish(item, 'short').problem).toBe('reason_too_short')
    expect(REASON_MIN_CHARS).toBeGreaterThan(5)
  })

  it('unpublishes with a real reason', () => {
    const result = unpublish(item, 'Off brand after the rebrand')
    expect(result.problem).toBe(null)
    expect(result.item.state).toBe('unpublished')
  })

  it('leaves installed copies in place and stops new installs', () => {
    expect(unpublishEffect()).toEqual({
      removedFromDiscovery: true,
      newInstalls: false,
      installedCopies: 'stay',
      noticeKey: 'library.workspace.unpublishedNotice',
    })
  })

  it('restores with the id, version and usage count intact', () => {
    const hidden = { ...item, state: 'unpublished' as const }
    expect(restore(hidden)).toEqual({ ...item, state: 'listed' })
  })

  it('never lets an admin edit a design', () => {
    expect(adminMayEdit()).toBe(false)
  })

  it('logs every action with actor, time and reason', () => {
    expect(auditEntry('@admin', 'unpublish', 'calm-exams', ' Off brand ', 1)).toEqual({
      actorHandle: '@admin',
      action: 'unpublish',
      itemId: 'calm-exams',
      reason: 'Off brand',
      at: 1,
    })
  })
})

describe('csv export', () => {
  it('carries exactly the visible columns', () => {
    const csv = toCsv([item])
    expect(csv.split('\n')[0]).toBe(LIBRARY_COLUMNS.join(','))
    expect(csv.split('\n')[1]).toBe('Calm for exams,@ahmed,2,14,pass,listed')
  })

  it('quotes a value with a comma in it', () => {
    const csv = toCsv([{ ...item, name: 'Calm, quiet' }])
    expect(csv).toContain('"Calm, quiet"')
  })
})

describe('workspace licensing', () => {
  it('defaults to all rights reserved for internal use', () => {
    expect(workspaceDefaultLicense(null)).toBe('ARR')
    expect(workspaceDefaultLicense('CC-BY-4.0')).toBe('CC-BY-4.0')
  })

  it('lets an author open the licence and refuses to tighten it', () => {
    expect(authorLicenseChoice('CC-BY-4.0', 'CC0')).toEqual({ ok: true, problem: null })
    expect(authorLicenseChoice('CC-BY-4.0', 'ARR')).toEqual({
      ok: false,
      problem: 'more_restrictive',
    })
  })

  it('keeps a leaving member design and credit, without letting them unpublish it', () => {
    expect(leavingMember('CC-BY-4.0')).toEqual({
      staysInLibrary: true,
      creditKept: true,
      canUnpublish: false,
      personalCopyAllowed: true,
    })
    expect(leavingMember('ARR').personalCopyAllowed).toBe(false)
  })
})
