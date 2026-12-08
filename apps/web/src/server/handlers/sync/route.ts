/**
 * /api/sync — Serverless free Cloud Sync (Dropbox, GitHub Secret Gist / Private Repo,
 * Google Drive, WebDAV) + optional AES-256-GCM E2EE configuration and execution.
 *
 * Runtime-neutral: outbound HTTP goes exclusively through `networkFetch` from
 * `@learning-hub/ai-adapters` (Node `fetch` on web, `@tauri-apps/plugin-http`
 * in Windows/Android Web Worker). Sync credentials stay strictly device-local in
 * `sync_configs` and are masked on GET.
 */
import { z } from 'zod'
import { networkFetch } from '@learning-hub/ai-adapters/network'
import { executeCloudSync } from '@learning-hub/db/cloud-sync'
import { getSyncConfig, listSyncDevices, saveSyncConfig } from '@learning-hub/db/sync'
import { listMergeConflicts, listMergeReports } from '@learning-hub/db/sync-report'
import {
  getSyncDiagnostics,
  recordSyncAttempt,
  recordSyncFailure,
  recordSyncSuccess,
} from '@learning-hub/db/sync-status'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { safeMessage } from '../errors'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const syncProviderSchema = z.enum(['none', 'dropbox', 'github', 'gdrive', 'webdav'])

const syncConfigSchema = z.object({
  provider: syncProviderSchema.optional(),
  config: z.record(z.string().max(64), z.string().max(4096)).optional(),
  encryptionEnabled: z.boolean().optional(),
  passphrase: z.string().max(512).nullable().optional(),
})

/** Client-side device descriptor (stable localStorage UUID — never DB-derived). */
const syncDeviceSchema = z.object({
  deviceId: z.string().min(8).max(64),
  name: z.string().min(1).max(80),
  platform: z.string().max(40).nullable().optional(),
})

const syncActionSchema = z.object({
  action: z.enum(['test', 'pull', 'push', 'sync']),
  override: syncConfigSchema.optional(),
  device: syncDeviceSchema.optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const params = new URL(req.url).searchParams
  // ?view=merge-reports: the device-local merge report log (counts only), newest first.
  if (params.get('view') === 'merge-reports') {
    const limit = Number(params.get('limit') ?? 50)
    return Response.json(
      { ok: true, reports: listMergeReports(Number.isFinite(limit) ? limit : 50) },
      { headers: { 'cache-control': 'no-store' } },
    )
  }
  // ?view=merge-conflicts: last-write-wins decisions with differing content (metadata only).
  if (params.get('view') === 'merge-conflicts') {
    const limit = Number(params.get('limit') ?? 100)
    return Response.json(
      { ok: true, conflicts: listMergeConflicts(Number.isFinite(limit) ? limit : 100) },
      { headers: { 'cache-control': 'no-store' } },
    )
  }
  // ?view=diagnostics: the sync health report (HIS-049). Counts, timings, error codes and
  // revisions only; available offline from device-local tables.
  if (params.get('view') === 'diagnostics') {
    return Response.json(
      { ok: true, diagnostics: getSyncDiagnostics() },
      { headers: { 'cache-control': 'no-store' } },
    )
  }
  const thisDeviceId = params.get('deviceId')
  return Response.json({
    ok: true,
    sync: getSyncConfig({ maskSecrets: true }),
    devices: listSyncDevices(thisDeviceId),
  })
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, syncConfigSchema)
  saveSyncConfig(body)
  return Response.json({
    ok: true,
    sync: getSyncConfig({ maskSecrets: true }),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, syncActionSchema)
  // Device-local status record (HIS-033): every attempt leaves a trace, and a failed status
  // write never fails or hides the sync itself.
  try {
    recordSyncAttempt(body.action)
  } catch {
    // best-effort
  }
  try {
    const result = await executeCloudSync({
      action: body.action,
      override: body.override,
      device: body.device,
      fetchFn: networkFetch,
    })
    try {
      recordSyncSuccess({
        action: body.action,
        provider: result.provider,
        encryptionEnabled: result.encrypted,
        keyVersion: result.encrypted ? 1 : null,
        pushStats: result.pushStats,
      })
    } catch {
      // best-effort
    }
    return Response.json({
      ...result,
      sync: getSyncConfig({ maskSecrets: true }),
      devices: listSyncDevices(body.device?.deviceId),
    })
  } catch (err) {
    try {
      recordSyncFailure({ action: body.action, error: err })
    } catch {
      // best-effort
    }
    const message = err instanceof Error ? err.message : 'Cloud sync failed'
    const isClientOrConfigError =
      /requires|passphrase|Select a Cloud Sync|format|URL must|Decryption|not valid JSON|No cloud sync/i.test(
        message,
      )
    return Response.json(
      { ok: false, error: safeMessage(err) },
      { status: isClientOrConfigError ? 400 : 502 },
    )
  }
})
