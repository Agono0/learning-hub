/**
 * Pieces the two backup handlers share. They live here, not in a route module, so no route file
 * imports another route file and each route module exports only its HTTP methods.
 */
import { resolveDbPath } from '@learning-hub/db/client'
import { LATEST_MIGRATION_ID } from '@learning-hub/db/migrations'
import { validateDestinationPath } from '@learning-hub/core/pages/backup-plan'
import { ApiError } from '@/lib/api'

/** Highest applied migration id; a restore compares it with the manifest's. */
export const SCHEMA_VERSION = LATEST_MIGRATION_ID

export interface BackupIndexPage {
  id: string
  parentId: string | null
  title: string
  path: string
  links: string[]
}

/** Node file work loads lazily: the native webview runs the same handler without node builtins. */
export async function nodeFs() {
  return import('node:fs/promises')
}
export async function nodePath() {
  return import('node:path')
}

export async function appDataDir(): Promise<string> {
  const { dirname } = await nodePath()
  return dirname(resolveDbPath())
}

/** A destination problem is a 400 carrying the catalog's destination sentence; the code stays in the message. */
export async function checkDestination(destination: string) {
  const check = validateDestinationPath(destination, await appDataDir())
  if (!check.ok) {
    throw new ApiError(400, `Destination refused: ${check.problem}`, {
      messageId: 'backup.plan.destination-problem',
    })
  }
}

/**
 * The app version a backup manifest records. Read from the build env here, not from `@/lib/updates`,
 * which is a client module that pulls the transport layer into the server handler graph.
 */
export const BACKUP_APP_VERSION: string = process.env.LH_APP_VERSION || 'dev'
