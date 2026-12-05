import { describe, expect, it } from 'vitest'
import { strToU8 } from 'fflate'
import {
  BACKUP_MANIFEST_PATH,
  buildWorkspaceArchive,
  pagePath,
  readWorkspaceArchive,
  verifyWorkspaceArchive,
} from '../src/pages/backup-archive'

const build = () =>
  buildWorkspaceArchive({
    appVersion: 'learning-hub',
    schemaVersion: 1,
    now: 1_700_000_000_000,
    scope: { kind: 'workspace', id: 'ws1' },
    pages: [
      { path: 'pages/annual-report.md', markdown: '# Annual report\n' },
      { path: 'pages/notes.md', markdown: '# Notes\n' },
    ],
    structure: { pages: [{ id: 'p1', title: 'Annual report' }], links: { nodes: [], edges: [] } },
    files: new Map([['attachments/scan.pdf', strToU8('pdf bytes')]]),
  })

describe('workspace backup archive', () => {
  it('writes a manifest that names every entry with a checksum', () => {
    const { manifest } = build()
    expect(manifest.pages).toBe(2)
    const paths = manifest.files.map((f) => f.path)
    expect(paths).toContain('pages/annual-report.md')
    expect(paths).toContain('structure.json')
    expect(paths).toContain('attachments/scan.pdf')
    expect(paths).not.toContain(BACKUP_MANIFEST_PATH)
    expect(manifest.files.every((f) => /^[0-9a-f]+$/.test(f.checksum))).toBe(true)
  })

  it('reads its own archive back and verifies every file', () => {
    const { bytes } = build()
    const read = readWorkspaceArchive(bytes)
    expect(read.manifest?.scope).toEqual({ kind: 'workspace', id: 'ws1' })
    expect([...read.files.keys()]).toContain('pages/notes.md')
    expect(read.structure).not.toBeNull()
    expect(verifyWorkspaceArchive(bytes).verdict).toBe('verified')
  })

  it('calls a tampered file corrupt rather than verified', () => {
    const { bytes } = build()
    const tampered = new Uint8Array(bytes)
    // Flip a byte inside the stored data; the checksum no longer matches.
    tampered[Math.floor(tampered.length / 2)] ^= 0xff
    const report = verifyWorkspaceArchive(tampered)
    expect(['failed', 'no-manifest']).toContain(report.verdict)
    expect(report.verdict).not.toBe('verified')
  })

  it('reports a missing manifest instead of pretending the files are fine', () => {
    const { bytes } = build()
    const read = readWorkspaceArchive(bytes)
    expect(read.manifest).not.toBeNull()
    expect(verifyWorkspaceArchive(new Uint8Array(0)).verdict).toBe('no-manifest')
  })

  it('makes a readable file name and keeps two pages with one title apart', () => {
    const taken = new Set<string>()
    expect(pagePath('Annual Report', 'p1', taken)).toBe('pages/annual-report.md')
    expect(pagePath('Annual Report', 'p2', taken)).toBe('pages/annual-report-2.md')
    expect(pagePath('   ', 'abcdef123456', taken)).toBe('pages/abcdef123456.md')
  })
})
