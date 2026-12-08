/**
 * /api/backup — whole-database backup, destructive restore, and non-destructive Smart Merge.
 * GET  → backup envelope as a JSON download. It carries no credentials: AI keys and the auth
 *        tables are blank, because those tables are in `DEVICE_LOCAL_TABLES` (backup.ts).
 * POST → `?mode=merge` runs non-destructive `mergeBackup()` (unioning append-only
 *        logs + FSRS history replay); default `?mode=replace` runs `restoreKeepingAuth()`, whose
 *        result names the tables the restore emptied (`emptied`) and the device-local tables it
 *        left alone (`skippedDeviceLocal`), so the response says what a replace actually did.
 *        Accepts both plain `BackupFile` JSON and `EncryptedSyncEnvelope` (with
 *        `{ envelope, passphrase }` or stored sync passphrase).
 *        A replace first writes a pre-restore copy (see ./safety-store.ts, GET/POST /api/backup/safety).
 */
import { isEncryptedSyncEnvelope } from '@learning-hub/core/sync-crypto'
import { decryptSyncPayload } from '@learning-hub/core/sync-crypto'
import { inspectBackup } from '@learning-hub/db/backup'
import { getSyncConfig } from '@learning-hub/db/sync'
import { mergeBackupLogged } from '@learning-hub/db/sync-report'
import { ApiError, markRouteHandler, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { readBoundedJson } from './bounded-json'
import { exportableBackup } from './export-filter'
import { restoreKeepingAuth } from './keep-auth'
import { SafetyRefusal, takeSafety } from './safety-store'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['backup.read', 'backup.restore'],
} as const

/** Restore body cap — a full backup envelope for this app stays well below this. */
const MAX_BACKUP_BODY_BYTES = 64 * 1024 * 1024

/**
 * Stable refusals a restore answers with, so the page can say them in the person's language instead
 * of rendering the English message (#6445). Same shape as `pages/route.ts` (`not_found`),
 * `api-keys/_session.ts` (`session_required`) and `widget-presets` (`invalid` / `limit`): the code
 * rides next to `error` and never replaces it.
 */
export const BACKUP_PASSPHRASE_REQUIRED = 'backup_passphrase_required'
export const BACKUP_DECRYPT_FAILED = 'backup_decrypt_failed'

export const GET = withRoute(async (req: Request) => {
  requireSessionOnly(req, {
    capability: 'backup.read',
    message: 'A key cannot export or restore the database. Use a signed-in session.',
  })
  const backup = exportableBackup()
  return new Response(JSON.stringify(backup), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="learning-hub-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      'cache-control': 'no-store',
    },
  })
})

/**
 * Builds the POST handler. The limit is a parameter only so tests can use a small one; the
 * exported POST uses the 64 MiB policy. The header is a quick refusal; the streamed byte count
 * in `readBoundedJson` is what enforces the limit when the header is missing or wrong.
 */
export function createBackupPost(maxBytes: number) {
  const handler = withRoute(async (req: Request) => {
    requireSessionOnly(req, {
      capability: 'backup.restore',
      message: 'A key cannot export or restore the database. Use a signed-in session.',
    })
    const contentLength = Number(req.headers.get('content-length') ?? 0)
    if (contentLength > maxBytes) {
      throw new ApiError(413, 'backup payload exceeds the 64MB limit')
    }

    const rawBody = await readBoundedJson(req, maxBytes)
    let payload: unknown = rawBody
    let bodyPassphrase: string | undefined

    if (
      rawBody &&
      typeof rawBody === 'object' &&
      'envelope' in (rawBody as Record<string, unknown>)
    ) {
      const wrapped = rawBody as { envelope: unknown; passphrase?: unknown }
      payload = wrapped.envelope
      if (typeof wrapped.passphrase === 'string') {
        bodyPassphrase = wrapped.passphrase
      }
    }

    if (isEncryptedSyncEnvelope(payload)) {
      const pass = bodyPassphrase || getSyncConfig({ maskSecrets: false }).passphrase
      if (!pass) {
        throw new ApiError(
          400,
          'Backup file is encrypted — enter its passphrase to restore',
          undefined,
          BACKUP_PASSPHRASE_REQUIRED,
        )
      }
      try {
        const decryptedJson = await decryptSyncPayload(payload, pass)
        payload = JSON.parse(decryptedJson)
      } catch {
        // The crypto layer's own sentence is deliberately not forwarded: it belongs to that layer,
        // it can vary by runtime, and the page must switch on the code below rather than render it.
        throw new ApiError(
          400,
          'The backup could not be decrypted',
          undefined,
          BACKUP_DECRYPT_FAILED,
        )
      }
    }

    const params = new URL(req.url).searchParams
    if (params.get('action') === 'inspect') {
      return Response.json(
        { ok: true, inspection: inspectBackup(payload) },
        { headers: { 'cache-control': 'no-store' } },
      )
    }
    const mode = params.get('mode')
    if (mode === 'merge') {
      const mergeResult = await mergeBackupLogged(payload, 'restore-merge')
      return Response.json({ ok: true, mode: 'merge', ...mergeResult })
    }

    // Default mode='replace' preserves backwards compatibility: zod-validates & replaces inside one tx.
    // A Full Replace deletes everything first: keep a copy the learner can put back.
    let safety
    try {
      safety = await takeSafety('replace')
    } catch (err) {
      if (err instanceof SafetyRefusal)
        throw new ApiError(409, `${err.message}; nothing was changed`)
      throw err
    }
    const result = restoreKeepingAuth(payload)
    return Response.json({ ok: true, mode: 'replace', safetyCopy: safety.id, ...result })
  })
  // An adapter around an already-wrapped handler: it adds the no-store header the inspect action
  // needs and changes nothing else. Marked as an adapter so the handler seam finds it and so it is
  // clear it is not the factory - the error envelope and the timing come from `handler` inside.
  return markRouteHandler(async (req: Request, context?: unknown) => {
    const response = await handler(req, context)
    if (new URL(req.url).searchParams.get('action') === 'inspect') {
      response.headers.set('cache-control', 'no-store')
    }
    return response
  })
}

export const POST = createBackupPost(MAX_BACKUP_BODY_BYTES)
