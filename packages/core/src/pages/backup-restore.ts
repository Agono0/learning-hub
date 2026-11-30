/**
 * Restoring a workspace backup (spec 04 PGS-344).
 *
 * A restore never runs on an archive it has not verified: an unverified backup is the one thing that
 * can turn a bad day into a lost workspace. The plan is pure, so the counts can be shown before
 * anything is written, and merge mode only ever adds pages: nothing already in the workspace is
 * overwritten or deleted.
 */
import { strFromU8 } from 'fflate'
import { verifyBackup, type BackupManifest } from './backup-plan'
import { readWorkspaceArchive, type ReadArchive } from './backup-archive'

export type RestoreMode = 'merge' | 'replace'

export interface WorkspaceRestorePage {
  path: string
  title: string
  markdown: string
}

export interface WorkspaceRestorePlan {
  ok: boolean
  /** Why the restore was refused, in a key the surface can show. */
  reason: 'no-manifest' | 'unverified' | 'empty' | null
  pages: WorkspaceRestorePage[]
  manifest: BackupManifest | null
}

interface StructurePage {
  id: string
  title: string
  parentId: string | null
  position: string
}

/** The title a page file carries: the structure entry when there is one, else the file name. */
function titleOf(path: string, structure: unknown): string {
  const pages =
    structure &&
    typeof structure === 'object' &&
    Array.isArray((structure as { pages?: unknown }).pages)
      ? ((structure as { pages: StructurePage[] }).pages ?? [])
      : []
  const file = path.replace(/^pages\//, '').replace(/\.md$/, '')
  const match = pages.find((p) => {
    const base = p.title
      .trim()
      .toLowerCase()
      .replace(/[\\/:*?"<>|#%]+/g, ' ')
      .replace(/\s+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
    return base === file || `${base}-` === file.slice(0, base.length + 1)
  })
  return match?.title ?? file.replace(/-/g, ' ')
}

export function planWorkspaceRestore(bytes: Uint8Array): WorkspaceRestorePlan {
  const read: ReadArchive = readWorkspaceArchive(bytes)
  if (!read.manifest) return { ok: false, reason: 'no-manifest', pages: [], manifest: null }
  const report = verifyBackup(read.manifest, read.files)
  if (report.verdict !== 'verified')
    return { ok: false, reason: 'unverified', pages: [], manifest: read.manifest }
  const pages: WorkspaceRestorePage[] = []
  for (const [path, data] of [...read.files].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!path.startsWith('pages/') || !path.endsWith('.md')) continue
    pages.push({ path, title: titleOf(path, read.structure), markdown: strFromU8(data) })
  }
  if (pages.length === 0) return { ok: false, reason: 'empty', pages: [], manifest: read.manifest }
  return { ok: true, reason: null, pages, manifest: read.manifest }
}
