/**
 * The backup run itself, outside any request (spec 04 PGS-340 to PGS-344).
 *
 * `POST /api/backup/run` and the scheduled runner both call `runBackup`, so a backup a schedule
 * writes is what the Run now button writes: same manifest, same split, same read-back
 * verification, same `recordBackupRun` call the health line reads.
 */
import { recordBackupRun } from '@learning-hub/db/repos/backup-schedule'
import { storedOutgoingLinks } from '@learning-hub/db/repos/page-graph'
import { getStoredPage, listStoredPages } from '@learning-hub/db/repos/pages'
import {
  buildBackupManifest,
  planParts,
  verifyBackup,
  verifyReportText,
  type BackupManifest,
} from '@learning-hub/core/pages/backup-plan'
import {
  BACKUP_APP_VERSION,
  SCHEMA_VERSION,
  checkDestination,
  nodeFs,
  nodePath as loadPath,
  type BackupIndexPage,
} from './backup-shared'

const encoder = new TextEncoder()

/** Every live page as `pages/<id>.md` plus `index.json` with the tree and resolved links. */
export function collectEntries(workspaceId: string) {
  const pages = listStoredPages(workspaceId)
  const entries = new Map<string, Uint8Array>()
  const index: BackupIndexPage[] = []
  for (const page of pages) {
    const path = `pages/${page.id}.md`
    const detail = getStoredPage(page.id, workspaceId)
    entries.set(path, encoder.encode(detail.markdown))
    index.push({
      id: page.id,
      parentId: page.parentId ?? null,
      title: page.title,
      path,
      links: storedOutgoingLinks(page.id, workspaceId)
        .map((l) => l.targetPageId)
        .filter((id): id is string => typeof id === 'string' && id.length > 0),
    })
  }
  entries.set('index.json', encoder.encode(JSON.stringify({ workspaceId, pages: index }, null, 2)))
  return { pages, entries }
}

export function totalBytes(entries: ReadonlyMap<string, Uint8Array>): number {
  let sum = 0
  for (const bytes of entries.values()) sum += bytes.byteLength
  return sum
}

function summarise(manifest: BackupManifest, parts: number[]) {
  return {
    appVersion: manifest.appVersion,
    schemaVersion: manifest.schemaVersion,
    createdAt: manifest.createdAt,
    pages: manifest.pages,
    files: manifest.files.length,
    bytes: manifest.files.reduce((sum, f) => sum + f.bytes, 0),
    parts,
  }
}

export interface BackupRunResult {
  dir: string
  manifest: ReturnType<typeof summarise>
  verify: ReturnType<typeof verifyBackup>
  verifyText: string
  bytes: number
  /** The verdict the health line will show, so a caller does not re-derive it from `verify`. */
  verdict: 'verified' | 'failed'
}

/** Write a workspace backup to `destination` and record the run. A refused destination throws. */
export async function runBackup(
  workspaceId: string,
  destination: string,
  at: number = Date.now(),
): Promise<BackupRunResult> {
  await checkDestination(destination)
  const { pages, entries } = collectEntries(workspaceId)
  const manifest = buildBackupManifest({
    appVersion: BACKUP_APP_VERSION,
    schemaVersion: SCHEMA_VERSION,
    createdAt: at,
    scope: { kind: 'workspace', id: workspaceId },
    pages: pages.length,
    entries,
  })
  const parts = planParts(totalBytes(entries))
  const { mkdir, readFile, writeFile } = await nodeFs()
  const nodePath = await loadPath()
  const dir = nodePath.resolve(destination)
  await mkdir(dir, { recursive: true })
  for (const [entryPath, bytes] of entries) {
    const target = nodePath.join(/*turbopackIgnore: true*/ dir, entryPath)
    await mkdir(nodePath.dirname(target), { recursive: true })
    await writeFile(target, bytes)
  }
  await writeFile(
    nodePath.join(/*turbopackIgnore: true*/ dir, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
  )

  // Read the files back so verification checks the bytes on disk, not the bytes in memory.
  const written = new Map<string, Uint8Array>()
  for (const file of manifest.files) {
    try {
      written.set(
        file.path,
        await readFile(nodePath.join(/*turbopackIgnore: true*/ dir, file.path)),
      )
    } catch {
      /* a file that cannot be read is reported as missing by verifyBackup */
    }
  }
  const verify = verifyBackup(manifest, written)
  const bytes = totalBytes(entries)
  const verdict = verify.verdict === 'verified' ? 'verified' : 'failed'
  // A finished run is what the health line and the reminder read, so the facts are stored here.
  recordBackupRun(workspaceId, { at: manifest.createdAt, bytes, verify: verdict })
  return {
    dir,
    manifest: summarise(manifest, parts),
    verify,
    verifyText: verifyReportText(verify),
    bytes,
    verdict,
  }
}
