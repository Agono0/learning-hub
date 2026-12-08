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
 *
 * The run itself is `runBackup` in `src/server/backup-run.ts`: the scheduled runner writes the
 * same backup from outside any request (`src/server/backup-due.ts`).
 */
import { z } from 'zod'
import { planParts, validateDestinationPath } from '@learning-hub/core/pages/backup-plan'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { pageScope } from '../../pages/_collab'
import { BACKUP_APP_VERSION, SCHEMA_VERSION, appDataDir } from '../../../backup-shared'
import { collectEntries, runBackup, totalBytes } from '../../../backup-run'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.workspace',
} as const

const querySchema = z
  .object({ workspaceId: z.string().optional(), destination: z.string() })
  .strict()

export const GET = withRoute(async (req: Request) => {
  // A backup destination is a path on the server, and this answers whether that path is usable, so
  // it is a settings read rather than a content read.
  const workspaceId = pageScope(req, 'settings.workspace')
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
    appVersion: BACKUP_APP_VERSION,
  })
})

const runSchema = z.object({ destination: z.string() }).strict()

export const POST = withRoute(async (req: Request) => {
  // A run writes the workspace's pages to a path the caller names: it is the widest thing this
  // surface does, so it needs the workspace-settings capability.
  const workspaceId = pageScope(req, 'settings.workspace')
  const { destination } = await readJson(req, runSchema)
  return Response.json(await runBackup(workspaceId, destination))
})
