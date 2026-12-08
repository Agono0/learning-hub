/**
 * GET /api/capture/settings/export?localDate=YYYY-MM-DD&device=<json>
 *
 * The capture settings file on its own (spec 17.07, CST-010; CAP-33), separate from the whole
 * backup. It carries the four groups the transfer allows: preferences, templates, destination
 * defaults and shortcut choices. It never carries the capture address, the aliases, the sender
 * lists, a pairing token or the sync passphrase. Those are read here on purpose, so the stripping
 * runs over a snapshot that really holds them instead of over a promise.
 *
 * `device` is this browser's own choices (per-surface defaults, audio retention, the notification
 * switch) as a flat string map: they are device settings and the server keeps no copy. The byte
 * limit and the file name's local date are the core rules (`buildTransferFile`).
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { userSettings } from '@learning-hub/db/schema/10-ai-canvas-chat'
import * as captureMailRepo from '@learning-hub/db/repos/capture-mail'
import { MAIL_DOMAIN } from '@learning-hub/core/capture/mail-address'
import { buildTransferFile, forbiddenKeysIn } from '@learning-hub/core/capture/settings-transfer'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.read' } as const

const deviceSchema = z.object({
  preferences: z.record(z.string().max(80), z.string().max(500)).default({}),
  templates: z.array(z.unknown()).max(50).default([]),
})

const querySchema = z.object({
  /** The learner's own date, which is what the file is named after. */
  localDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** This browser's device choices, serialized. Absent for a server-only export. */
  device: z.string().max(20_000).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.read' })
  const query = readQuery(req, querySchema)

  let device: { preferences: Record<string, string>; templates: unknown[] } = {
    preferences: {},
    templates: [],
  }
  if (query.device !== undefined) {
    let raw: unknown
    try {
      raw = JSON.parse(query.device)
    } catch {
      throw new ApiError(400, 'device is not valid JSON')
    }
    const parsed = deviceSchema.safeParse(raw)
    if (!parsed.success) throw new ApiError(400, 'device is not a settings document')
    device = parsed.data
  }

  const addresses = captureMailRepo.addresses()
  const live = addresses.filter((row) => row.revokedAt === null)
  const settings = db.select().from(userSettings).where(eq(userSettings.id, 'default')).get()

  const built = buildTransferFile(
    {
      preferences: device.preferences,
      templates: device.templates,
      destinationDefaults: Object.fromEntries(
        live.map((row) => [row.label, row.destinationId ?? 'inbox']),
      ),
      shortcuts: { singleKeyShortcuts: String(settings?.singleKeyShortcuts ?? true) },
      // Present in the snapshot and dropped by the builder, so the test proves the stripping.
      captureAddress: live[0] === undefined ? null : `${live[0].localPart}@${MAIL_DOMAIN}`,
      aliases: live.slice(1).map((row) => row.label),
      senderLists: captureMailRepo.senders(),
    },
    query.localDate,
  )

  // Belt and braces: a file that still carries a forbidden name never leaves the server.
  const leaked = forbiddenKeysIn(built.file)
  if (leaked.length > 0) throw new ApiError(500, 'the settings file would carry a secret')

  return Response.json({
    fileName: built.fileName,
    file: built.file,
    byteSize: built.byteSize,
    dropped: built.dropped,
  })
})
