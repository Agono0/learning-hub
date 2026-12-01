/**
 * Browser client for the public-site routes (spec 14.4). One small wrapper so the workspace and
 * the public page share the transport rules (no raw fetch) and the same error shape.
 */
import { apiGet, apiSend } from './transport'

export interface SitePageView {
  pageId: string
  title: string
  slug: string
  depth: number
  includeChildren: boolean
}

/** One row of the publish sheet's tree: a page, ticked or not (spec 14.4 SIT-001). */
export interface SiteTreeRowView {
  pageId: string
  title: string
  depth: number
  included: boolean
  includeChildren: boolean
  coveredByAncestor: boolean
}

export interface SiteView {
  id: string
  workspaceId: string
  rootPageId: string
  title: string
  description: string
  mode: 'view' | 'play' | 'edit'
  theme: Record<string, unknown> | null
  publicId: string | null
  publishedAt: number | null
  unpublishedAt: number | null
  indexable: boolean
  wiki: boolean
  pageCount: number
  updatedAt: number
  pages: SitePageView[]
  tree: SiteTreeRowView[]
  /** Pages that will publish a placeholder instead of their content (SIT-001 rule 8). */
  broken: { pageId: string; title: string }[]
  newPages: number
  editors: string[]
}

export interface SiteSummaryView {
  id: string
  title: string
  mode: 'view' | 'play' | 'edit'
  publicId: string | null
  publishedAt: number | null
  unpublishedAt: number | null
  indexable: boolean
  wiki: boolean
  pageCount: number
  updatedAt: number
}

/** One language as the visitor's switcher offers it (spec 14.121 MSL-001). */
export interface SiteLanguageOptionView {
  language: string
  /** The language's own name, never a translation of it. */
  name: string
  state: 'current' | 'available' | 'not_available'
  /** The page this option leads to, or null when there is nothing to lead to. */
  slug: string | null
}

/** One page's language facts, as the owner's settings sheet shows them. */
export interface SiteLanguageRowView {
  pageId: string
  title: string
  language: string
  counterpartPageId: string | null
  noTranslationNeeded: boolean
}

/** The owner's language report: declared languages, pages, and the gaps. */
export interface SiteLanguageReportView {
  languages: string[]
  primaryLanguage: string
  pages: SiteLanguageRowView[]
  gaps: { language: string; name: string; pages: string[]; titles: string[] }[]
  clear: boolean
}

export interface PublicSiteView {
  site: {
    publicId: string
    title: string
    description: string
    mode: 'view' | 'play' | 'edit'
    language: 'en' | 'ar'
    wiki: boolean
    indexable: boolean
    nav: { pageId: string; title: string; slug: string; children: unknown[] }[]
    page: {
      slug: string
      title: string
      markdown: string
      depth: number
      review: { state: string; verifiedAt: number | null; verifiedBy: string | null }
    }
    maskedTitles: string[]
    /** The switcher, one option per declared language (spec 14.121). */
    languages: SiteLanguageOptionView[]
    /** True when the visitor asked for a language this page has no counterpart
     * in and was served the page we do have instead. */
    languageFallback: boolean
  }
  meta: { robots: string; referrer: string; canonical: string }
}

export const sitesApi = {
  list: (workspaceId: string) =>
    apiGet<{ sites: SiteSummaryView[] }>('/api/sites', { workspaceId }).then((r) => r.sites),
  create: (input: { workspaceId: string; rootPageId: string; title: string }) =>
    apiSend<{ site: SiteView }>('/api/sites', 'POST', input).then((r) => r.site),
  detail: (id: string) => apiGet<{ site: SiteView }>(`/api/sites/${id}`).then((r) => r.site),
  update: (
    id: string,
    patch: Partial<{
      title: string
      description: string
      mode: 'view' | 'play' | 'edit'
      indexable: boolean
      wiki: boolean
      editors: string[]
    }>,
  ) => apiSend<{ site: SiteView }>(`/api/sites/${id}`, 'PATCH', patch).then((r) => r.site),
  setPages: (id: string, pages: { pageId: string; includeChildren: boolean }[]) =>
    apiSend<{ site: SiteView }>(`/api/sites/${id}/pages`, 'POST', { pages }).then((r) => r.site),
  publish: (id: string) =>
    apiSend<{ site: SiteView; url: string }>(`/api/sites/${id}/publish`, 'POST').then((r) => r),
  unpublish: (id: string) =>
    apiSend<{ site: SiteView }>(`/api/sites/${id}/unpublish`, 'POST').then((r) => r.site),
  rotate: (id: string) =>
    apiSend<{ site: SiteView; url: string }>(`/api/sites/${id}/rotate`, 'POST').then((r) => r),
  remove: (id: string) => apiSend<{ ok: boolean }>(`/api/sites/${id}`, 'DELETE'),
  verify: (id: string, pageId: string) =>
    apiSend<{ page: { pageId: string; state: string } }>(
      `/api/sites/${id}/pages/${pageId}/verify`,
      'POST',
    ).then((r) => r.page),
  publicPage: (publicId: string, path?: string, language?: string) =>
    apiGet<PublicSiteView>(`/api/s/${publicId}`, {
      ...(path ? { path } : {}),
      ...(language ? { lang: language } : {}),
    }),
  languages: (id: string) =>
    apiGet<{ languages: SiteLanguageReportView }>(`/api/sites/${id}/languages`).then(
      (r) => r.languages,
    ),
  setLanguages: (
    id: string,
    patch: {
      languages?: string[]
      primaryLanguage?: string
      page?: {
        pageId: string
        language?: string
        counterpartPageId?: string | null
        noTranslationNeeded?: boolean
      }
    },
  ) =>
    apiSend<{ languages: SiteLanguageReportView }>(
      `/api/sites/${id}/languages`,
      'PATCH',
      patch,
    ).then((r) => r.languages),
}
