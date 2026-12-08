/**
 * /api/reading/prefs — the reader's own settings (18/30 RDM-005).
 *
 * Font, size, line height and direction preference. PUT takes the fields the reader changed and answers with the whole
 * settings object after validation, so the panel renders what was actually stored rather than what it asked for.
 */
import { z } from 'zod'
import { getReaderSettings, saveReaderSettings } from '@learning-hub/db/repos/reading-book'
import { withSetting, type ReaderSettings } from '@learning-hub/core/reading/reader-settings'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const prefsSchema = z.object({
  fontId: z.string().trim().max(60).optional(),
  sizeLevel: z.number().int().min(0).max(5).optional(),
  lineHeight: z.number().min(1.4).max(2.2).optional(),
  direction: z.enum(['auto', 'rtl', 'ltr']).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ settings: getReaderSettings() })
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, prefsSchema)
  const current: ReaderSettings = getReaderSettings()
  const next = saveReaderSettings(withSetting(current, body))
  return Response.json({ ok: true, settings: next })
})
