/**
 * POST /api/themes/harness/run — the publisher's pre-flight check on a theme (spec 19 MKT-1800).
 *
 * Runs the checks on the tokens it is given: contrast pairs, focus ring, print, the six fixtures and the
 * token diff. Nothing is uploaded, nothing is published and nothing is stored, so the response says
 * `uploaded: false` rather than leaving a client to assume it. The diff needs the last published version;
 * an offline run passes none, and the report says the diff was skipped instead of counting it as a pass.
 */
import { z } from 'zod'
import { runHarness, type ThemeTokens } from '@learning-hub/core/design-tokens/harness'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const tokens = z.record(z.string().min(1).max(80), z.string().min(1).max(80))
const themeSchema = z.object({ light: tokens, dark: tokens })
const bodySchema = z.object({
  theme: themeSchema,
  published: themeSchema.nullish(),
  offline: z.boolean().optional(),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  const offline = body.offline === true
  const report = runHarness({
    theme: body.theme as ThemeTokens,
    published: offline ? null : ((body.published ?? null) as ThemeTokens | null),
    offline,
  })
  return Response.json(report)
})
