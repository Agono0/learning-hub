/**
 * Backup run (spec 04 PGS-340 to PGS-344).
 *
 * GET  /api/backup/run?workspaceId=&destination=
 *   What a run would write: page count, total bytes, part count, and the destination check.
 *   Nothing is written.
 * POST /api/backup/run?workspaceId=  { destination }
 *   Builds the manifest from the live pages, splits it, writes every file under the destination,
 *   reads the files back and verifies each against its checksum. Answers the manifest summary and
 *   the verify report.
 */
import { z } from 'zod'
import {
  MIGRATIONS,
  getStoredPage,
  listStoredPages,
  recordBackupRun,
  resolveDbPath,
  storedOutgoingLinks,
} from '@learning-hub/db'
import {
  buildBackupManifest,
  planParts,
  validateDestinationPath,
  verifyBackup,
  verifyReportText,
  type BackupManifest,
} from '@learning-hub/core/pages/backup-plan'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { APP_VERSION } from '@/lib/updates'
import { pageScope } from '../../pages/_collab'

/** Highest applied migration id; a restore compares it with the manifest's. */
export const SCHEMA_VERSION = Math.max(...MIGRATIONS.map((m) => m.id))

export interface BackupIndexPage {
  id: string
  parentId: string | null
  title: string
  path: string
  links: string[]
}

const encoder = new TextEncoder()

/** Node file work loads lazily: the native webview runs the same handler without node builtins. */
async function fs() {
  return import('node:fs/promises')
}
async function path() {
  return import('node:path')
}

export async function appDataDir(): Promise<string> {
  const { dirname } = await path()
  return dirname(resolveDbPath())
}

/** Every live page as `pages/<id>.md` plus `index.json` with the tree and resolved links. */
function collectEntries(workspaceId: string) {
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

function totalBytes(entries: ReadonlyMap<string, Uint8Array>): number {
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

/** A destination problem is a 400 naming the core problem, so the screen shows the same text. */
export async function checkDestination(destination: string) {
  const check = validateDestinationPath(destination, await appDataDir())
  if (!check.ok) {
    throw new ApiError(400, `Destination refused: ${check.problem}`, {
      messageId: `backup.plan.destination.${check.problem}`,
    })
  }
}

const querySchema = z
  .object({ workspaceId: z.string().optional(), destination: z.string() })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req)
  const { destination } = readQuery(req, querySchema)
  const { pages, entries } = collectEntries(workspaceId)
  const bytes = totalBytes(entries)
  const check = validateDestinationPath(destination, await appDataDir())
  return Response.json({
    destination,
    destinationOk: check.ok,
    destinationProblem: check.ok ? null : check.problem,
    pages: pages.length,
    files: entries.size,
    bytes,
    parts: planParts(bytes),
    schemaVersion: SCHEMA_VERSION,
    appVersion: APP_VERSION || 'dev',
  })
})

const runSchema = z.object({ destination: z.string() }).strict()

export const POST = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req)
  const { destination } = await readJson(req, runSchema)
  await checkDestination(destination)
  const { pages, entries } = collectEntries(workspaceId)
  const manifest = buildBackupManifest({
    appVersion: APP_VERSION || 'dev',
    schemaVersion: SCHEMA_VERSION,
    createdAt: Date.now(),
    scope: { kind: 'workspace', id: workspaceId },
    pages: pages.length,
    entries,
  })
  const parts = planParts(totalBytes(entries))
  const { mkdir, readFile, writeFile } = await fs()
  const nodePath = await path()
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
  // A finished run is what the health line and the reminder read, so the facts are stored here.
  recordBackupRun(workspaceId, {
    at: manifest.createdAt,
    bytes: totalBytes(entries),
    verify: verify.verdict === 'verified' ? 'verified' : 'failed',
  })
  return Response.json({
    dir,
    manifest: summarise(manifest, parts),
    verify,
    verifyText: verifyReportText(verify),
  })
})
