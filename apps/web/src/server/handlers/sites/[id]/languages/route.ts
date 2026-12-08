/**
 * GET /api/sites/:id/languages — the site's declared languages, every page's
 * language facts, and the pages still missing a counterpart in each language
 * (spec 14.121 MSL-001, MSL-002).
 *
 * PATCH — declare the site's languages and primary, or set one page's language,
 * its counterpart and the owner's mark that it needs no translation. Every rule
 * (primary must be published in, a counterpart must exist and answer in another
 * language, gaps count published pages only) lives in the repo and in
 * `@learning-hub/core/sites`; this handler only refuses what those refuse.
 */
import { z } from 'zod'
import { SiteError } from '@learning-hub/core/sites'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { requirePageAccess } from '../../../pages/_collab'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

/** A language code is a short tag, never a sentence: two to ten letters. */
const languageCode = z
  .string()
  .trim()
  .min(2)
  .max(10)
  .regex(/^[A-Za-z][A-Za-z-]*$/, 'A language code looks like fr, tr or pt-BR')

const bodySchema = z.object({
  languages: z.array(languageCode).min(1).max(12).optional(),
  primaryLanguage: languageCode.optional(),
  page: z
    .object({
      pageId: z.string().trim().min(1).max(200),
      /** An empty string clears the page's language. */
      language: z.union([languageCode, z.literal('')]).optional(),
      counterpartPageId: z.string().trim().min(1).max(200).nullable().optional(),
      noTranslationNeeded: z.boolean().optional(),
    })
    .optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.read')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  return Response.json({ languages: sitesRepo.siteLanguageReport(id) })
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const body = await readJson(req, bodySchema)
  return guardSiteError(() => {
    if (body.languages !== undefined || body.primaryLanguage !== undefined)
      sitesRepo.setSiteLanguages(id, {
        languages: body.languages,
        primaryLanguage: body.primaryLanguage,
      })
    if (body.page) {
      const declared = sitesRepo.readSiteLanguages(id)
      const onSite = sitesRepo.listSitePageLanguages(id)
      const target = onSite.find((page) => page.pageId === body.page!.pageId)
      // A page that is not on the site has no language to set.
      if (!target) throw new SiteError('page_missing', 'That page is not on this site')
      // Being on the site proves the page exists in the site's workspace; it does not prove the
      // caller may change a fact about it. Declaring a page's language writes one.
      requirePageAccess(principal, site.workspaceId, body.page.pageId, 'content.edit', 'write')
      const language = body.page.language?.trim().toLowerCase()
      if (language !== undefined && language !== '' && !declared.languages.includes(language))
        throw new SiteError('conflict', 'Declare that language on the site first')
      if (body.page.counterpartPageId) {
        const other = onSite.find((page) => page.pageId === body.page!.counterpartPageId)
        if (!other) throw new SiteError('page_missing', 'That counterpart is not on this site')
        // The language this page will have once the patch lands: the one it is
        // being set to, or the one it already has.
        const nextLanguage = language ?? target.language
        // A counterpart that answers in the same language is a duplicate, not a translation.
        if (nextLanguage !== '' && other.language === nextLanguage)
          throw new SiteError('conflict', 'A counterpart must be in another language')
      }
      sitesRepo.setSitePageLanguage(id, body.page.pageId, {
        language,
        counterpartPageId: body.page.counterpartPageId,
        noTranslationNeeded: body.page.noTranslationNeeded,
      })
    }
    return Response.json({ languages: sitesRepo.siteLanguageReport(id) })
  })
})
