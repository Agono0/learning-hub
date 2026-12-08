/**
 * /api/support/bundle — the diagnostics bundle a person builds before contacting support (spec
 * 27.15, ENC-141).
 *
 * The person previews every section and unchecks the ones they do not want, so the route takes the
 * included list and the titles checkbox and answers with the file's shape, its two files and the
 * text of `bundle.json`. Titles are a separate checkbox because a title says what a note is about
 * (rule 4), and the answer says which fields stay out unless that box is ticked.
 *
 * Two sections have no reader in this build. The setup record and the diagnostic entries live on the
 * device and no route reads them, so the answer names them under `unavailable` with the reason and
 * fills them with nothing. A section filled with a plausible placeholder is worse than a named gap:
 * support would read it as evidence.
 */
import { z } from 'zod'
import { ENVELOPE_VERSION } from '@learning-hub/core/ai/transport'
import { TRANSPORT_ENVELOPE_VERSION } from '@learning-hub/core/collaborative/transport'
import {
  BUNDLE_SECTIONS,
  bundleFile,
  bundlePreview,
  bundleSections,
  diagnosticEntries,
} from '@learning-hub/core/support/bundle'
import { SUPPORT_ERROR_CODES } from '@learning-hub/core/support/scripts'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { APP_VERSION } from '@/lib/updates'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const schema = z
  .object({
    included: z.array(z.enum(BUNDLE_SECTIONS)).max(BUNDLE_SECTIONS.length),
    includeTitles: z.boolean().default(false),
  })
  .strict()

/** The sections this build can fill from a request, and why the other two are named instead. */
const UNAVAILABLE = [
  {
    section: 'ceremonyRecord',
    reason: 'the setup record is written on the device and no route reads it',
  },
  {
    section: 'diagnosticEntries',
    reason: 'the diagnostic entries are kept on the device and no route reads them',
  },
] as const

function platform(): string {
  return `${process.platform} ${process.arch}, node ${process.version}`
}

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, schema)
  const included = body.included
  const shape = bundleSections({ included, includeTitles: body.includeTitles })
  const wants = (section: string) => (included as readonly string[]).includes(section)
  const unavailable = UNAVAILABLE.filter((entry) => wants(entry.section))

  const bundle: Record<string, unknown> = {}
  if (wants('appVersion')) bundle.appVersion = APP_VERSION || 'dev'
  if (wants('platform')) bundle.platform = platform()
  if (wants('envelopeVersions'))
    bundle.envelopeVersions = {
      aiTransport: ENVELOPE_VERSION,
      collaborativeTransport: TRANSPORT_ENVELOPE_VERSION,
    }
  if (wants('errorCodes')) bundle.errorCodes = [...SUPPORT_ERROR_CODES]
  // Named, never invented: see the header.
  if (unavailable.length > 0) bundle.unavailable = unavailable.map((entry) => ({ ...entry }))

  const file = bundleFile({ randomId: globalThis.crypto.randomUUID() })
  const text = JSON.stringify({ ...bundle, titlesIncluded: shape.titlesIncluded }, null, 2)
  const summary = [
    `sections: ${included.join(', ') || 'none'}`,
    `titles: ${shape.titlesIncluded ? 'included' : 'left out'}`,
    `excluded fields: ${shape.excluded.join(', ')}`,
    `not in this file: ${unavailable.map((entry) => entry.section).join(', ') || 'nothing'}`,
    `entries: ${diagnosticEntries({ available: 0 })}`,
  ].join('\n')

  return Response.json({
    ok: true,
    appVersion: APP_VERSION || 'dev',
    platform: platform(),
    preview: bundlePreview(),
    shape,
    file,
    bundle,
    unavailable,
    text,
    summary,
    sizeBytes: text.length,
  })
})
