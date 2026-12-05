import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { buildWorkspaceArchive } from '../src/pages/backup-archive'
import { planWorkspaceRestore } from '../src/pages/backup-restore'

const archive = () =>
  buildWorkspaceArchive({
    appVersion: 'learning-hub',
    schemaVersion: 1,
    now: 1_700_000_000_000,
    scope: { kind: 'workspace', id: 'ws1' },
    pages: [
      { path: 'pages/annual-report.md', markdown: '# Annual report\n' },
      { path: 'pages/notes.md', markdown: '# Notes\n' },
    ],
    structure: { pages: [{ id: 'p1', title: 'Annual Report', parentId: null, position: 'a' }] },
  }).bytes

describe('restoring a workspace backup', () => {
  it('plans every page in the archive, taking the title from the structure', () => {
    const plan = planWorkspaceRestore(archive())
    expect(plan.ok).toBe(true)
    expect(plan.pages).toHaveLength(2)
    expect(plan.pages[0]!.title).toBe('Annual Report')
    expect(plan.pages[1]!.title).toBe('notes')
    expect(plan.pages[0]!.markdown).toContain('# Annual report')
  })

  it('refuses a file that is not a backup', () => {
    const plan = planWorkspaceRestore(new Uint8Array([9, 9, 9]))
    expect(plan.ok).toBe(false)
    expect(plan.reason).toBe('no-manifest')
    expect(plan.pages).toEqual([])
  })

  it('refuses an archive whose files do not match the manifest', () => {
    // A manifest that promises a checksum the file cannot have: exactly what a damaged copy looks like.
    const tampered = zipSync({
      'manifest.json': strToU8(
        JSON.stringify({
          appVersion: 'learning-hub',
          schemaVersion: 1,
          createdAt: 1,
          scope: { kind: 'workspace', id: 'ws1' },
          pages: 1,
          files: [{ path: 'pages/x.md', bytes: 2, checksum: 'deadbeef' }],
        }),
      ),
      'pages/x.md': strToU8('hi'),
    })
    const plan = planWorkspaceRestore(tampered)
    expect(plan.ok).toBe(false)
    expect(plan.reason).toBe('unverified')
    expect(plan.pages).toEqual([])
  })

  it('refuses an archive with no pages rather than reporting a restore of nothing', () => {
    const empty = buildWorkspaceArchive({
      appVersion: 'learning-hub',
      schemaVersion: 1,
      now: 1,
      scope: { kind: 'workspace', id: 'ws1' },
      pages: [],
      structure: { pages: [] },
    }).bytes
    const plan = planWorkspaceRestore(empty)
    expect(plan.ok).toBe(false)
    expect(plan.reason).toBe('empty')
  })
})
