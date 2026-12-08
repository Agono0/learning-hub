/**
 * /api/capture/sources/bibliography (spec 17.29, REF-003).
 *
 * GET ?style=apa|mla|bibtex|ris -> { style, text }: the whole source library formatted in one
 * style, alphabetical by author for apa and mla, in citation-key order for bibtex, in library
 * order for ris. Ready to copy or save as a file.
 */
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { formatBibliography } from '@learning-hub/core/capture/sources'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.read' } as const

const STYLES = new Set(['apa', 'mla', 'bibtex', 'ris'])

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.read' })
  const style = new URL(req.url).searchParams.get('style') ?? 'apa'
  if (!STYLES.has(style)) {
    return Response.json({ error: 'Style must be apa, mla, bibtex or ris.' }, { status: 400 })
  }
  const text = formatBibliography(
    captureOrganizeRepo.listSources(),
    style as 'apa' | 'mla' | 'bibtex' | 'ris',
  )
  return Response.json({ style, text })
})
