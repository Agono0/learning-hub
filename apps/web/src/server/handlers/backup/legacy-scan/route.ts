/**
 * /api/backup/legacy-scan: tells a learner whether an older backup file, or the cloud copy, may
 * hold data that should never have left the device. Read-only: nothing is changed or repaired.
 * GET  → { cloud: { state, lastSyncedAt } } for this install's cloud copy.
 * POST (a backup file as the body) → { scan: { status, flaggedTables, flaggedRows } }. The file is
 *   read in memory and dropped; neither names nor content come back, only counts.
 */
import { isEncryptedSyncEnvelope } from '@learning-hub/core/sync-crypto'
import { cloudCopyState, scanBackupFile } from '@learning-hub/core/backup-legacy-scan/index'
import { getSyncConfig } from '@learning-hub/db/sync'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { readBoundedJson } from '../bounded-json'
import { RESTORE_KEEPS_TABLES } from '../keep-auth'

export const access = { public: false, scope: 'actor', capability: 'backup.read' } as const

const MAX_SCAN_BODY_BYTES = 64 * 1024 * 1024
const NO_STORE = { 'cache-control': 'no-store' }

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'backup.read' })
  const cfg = getSyncConfig({ maskSecrets: true })
  return Response.json(
    {
      cloud: {
        state: cloudCopyState({
          provider: cfg.provider,
          encryptionEnabled: cfg.encryptionEnabled,
          lastSyncedAt: cfg.lastSyncedAt,
        }),
        lastSyncedAt: cfg.lastSyncedAt,
      },
    },
    { headers: NO_STORE },
  )
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'backup.read' })
  const payload = await readBoundedJson(req, MAX_SCAN_BODY_BYTES)
  const scan = scanBackupFile(payload, RESTORE_KEEPS_TABLES, {
    encrypted: isEncryptedSyncEnvelope(payload),
  })
  return Response.json({ scan }, { headers: NO_STORE })
})
