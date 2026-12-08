/**
 * POST /api/capture/settings/import — preview or apply a capture settings file (spec 17.07,
 * CST-010; CAP-33).
 *
 * Body: { mode: 'preview' | 'apply', file: <the file's text or object>, current: <this browser's
 * flat map>, accepted?: <the keys the person accepted> }.
 *
 * There is no default mode: a request that does not say preview or apply is refused. A preview
 * lists what would change and changes nothing. An apply replaces only the accepted keys and answers
 * with the merged preferences, which the section then writes into this device's store, because
 * these are device settings. A file over 256 KB is refused with the limit named, a file from a newer
 * version is refused by name, an older one is migrated, and keys this version does not know are
 * ignored and listed. All of those rules live in `@learning-hub/core/capture/settings-transfer`.
 */
import { z } from 'zod'
import {
  applyPreferences,
  importMode,
  parseTransferFile,
  previewPreferences,
  unknownPreferenceKeys,
} from '@learning-hub/core/capture/settings-transfer'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.rules' } as const

const bodySchema = z.object({
  mode: z.string().max(16),
  file: z.union([z.string().max(400_000), z.record(z.string(), z.unknown())]),
  /** What this browser holds now, so a preview can name the change. */
  current: z.record(z.string().max(80), z.string().max(500)).default({}),
  accepted: z.array(z.string().max(80)).max(200).optional(),
  /** The keys this build understands, so the preview can list the ones it does not. */
  known: z.array(z.string().max(80)).max(200).default([]),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const body = await readJson(req, bodySchema)

  const mode = importMode(body.mode)
  if (mode.refused) throw new ApiError(400, 'the request must say preview or apply')

  const text = typeof body.file === 'string' ? body.file : JSON.stringify(body.file)
  const parsed = parseTransferFile(text)
  if (!parsed.ok || parsed.file === null) {
    throw new ApiError(400, parsed.refusal ?? 'the settings file was refused')
  }

  const incoming = { ...parsed.file.preferences }
  // A key this build has no vocabulary for cannot change, so it is listed as unknown and left out of
  // the preview and the apply rather than shown as a change that would never happen.
  const vocabulary = new Set(body.known)
  const usable =
    vocabulary.size === 0
      ? incoming
      : Object.fromEntries(Object.entries(incoming).filter(([key]) => vocabulary.has(key)))

  if (mode.mode === 'preview') {
    const plan = previewPreferences(body.current, usable)
    return Response.json({
      mode: 'preview',
      changes: plan.changes,
      unknown: [...parsed.unknown, ...unknownPreferenceKeys(incoming, body.known)],
      version: parsed.file.version,
      migrate: parsed.migrate,
    })
  }

  const applied = applyPreferences(body.current, usable, body.accepted ?? [])
  return Response.json({
    mode: 'apply',
    applied: applied.replaced,
    preferences: applied.values,
    unknown: parsed.unknown,
  })
})
