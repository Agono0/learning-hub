/**
 * Browser client for the public-site routes (spec 14.4). One small wrapper so the workspace and
 * the public page share the transport rules (no raw fetch) and the same error shape.
 */
import type { SiteDatabaseWarningCode } from './sites-warning-codes'
import { apiGet, apiSend, apiUpload, hubFetch } from './transport'

export type { SiteDatabaseWarningCode }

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
  /** Third-party origins the owner opted into (SIT-004 rule 5). */
  embedDomains: string[]
  /** Every third-party domain the included pages would contact, with its opt-in state. */
  thirdParty: { domain: string; allowed: boolean }[]
  /** One sheet entry per included database page (SIT-003). */
  databases: SiteDatabaseSheetView[]
  /** The site's own assets (SIT-004). */
  assets: SiteAssetView[]
  /** The pages whose check is owed, oldest first (SIT-008). Absent on an older answer. */
  review?: SiteReviewRowView[]
}

/** One page in the owner's review queue (SIT-008), as the server ranks it: oldest first. */
export interface SiteReviewRowView {
  pageId: string
  title: string
  state: 'unverified' | 'verified' | 'needs_review' | 'stale'
  ageDays: number | null
  /** The days this page's checks are judged against; the site default until the owner sets one. */
  intervalDays: number
}

/** The publish sheet's view of one database page: the views to pick, the columns to tick. */
export interface SiteDatabaseSheetView {
  databaseId: string
  pageId: string
  title: string
  views: { id: string; name: string }[]
  columns: { id: string; name: string; type: string }[]
  published: { viewId: string; columns: string[]; maxRows: number } | null
  /** One per code in `SITE_DATABASE_WARNING_CODES`, so the panel's keys can be compared to it. */
  warnings: { code: SiteDatabaseWarningCode; detail?: string }[]
}

export interface SiteAssetView {
  assetId: string
  kind: 'image' | 'font' | 'media'
  path: string
  filename: string
  mime: string
  bytes: number
  licence: string | null
  source: string | null
}

/** The public table of a published database (SIT-003). */
export interface PublicSiteTable {
  viewId: string
  viewName: string
  columns: { id: string; name: string; type: string }[]
  rows: string[][]
  total: number
  offset: number
  nextOffset: number | null
  maxRows: number
  capped: boolean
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
    embedDomains: string[]
    blockedEmbeds: string[]
    database: { databaseId: string; table: PublicSiteTable } | null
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

export interface PublicMenuItemView {
  id: string
  kind: 'page' | 'external' | 'group'
  label: string
  href: string | null
  hidden: boolean
  children: PublicMenuItemView[]
}

/** The site's own not-found answer: the owner's text and the menu, never the index. */
export interface PublicMissView {
  text: string
  menu: PublicMenuItemView[]
}

export interface SiteSearchHitView {
  slug: string
  title: string
  snippet: { text: string; highlights: { start: number; end: number }[] }
}

export interface SiteSearchView {
  scope: 'site'
  query: string
  results: SiteSearchHitView[]
}

/** What the public page fetch found: a page, the site's 404, or an address that answers nothing. */
export type PublicPageResult =
  | { page: PublicSiteView & { search?: { enabled: boolean } } }
  | { miss: PublicMissView }
  | { unknown: true }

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
      /** Required to switch from edit to view (SIT-002 rule 5). */
      confirmSwitchToView: boolean
      indexable: boolean
      wiki: boolean
      editors: string[]
      embedDomains: string[] | null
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
  setReviewInterval: (id: string, pageId: string, intervalDays: number) =>
    apiSend<{ page: { pageId: string; intervalDays: number } }>(
      `/api/sites/${id}/pages/${pageId}/verify`,
      'PATCH',
      { intervalDays },
    ).then((r) => r.page),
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
  setDatabase: (id: string, databaseId: string, config: { viewId: string; columns: string[] }) =>
    apiSend<{ site: SiteView }>(`/api/sites/${id}/databases/${databaseId}`, 'PATCH', config).then(
      (r) => r.site,
    ),
  removeDatabase: (id: string, databaseId: string) =>
    apiSend<{ site: SiteView }>(`/api/sites/${id}/databases/${databaseId}`, 'DELETE').then(
      (r) => r.site,
    ),
  uploadAsset: (id: string, file: File, licence?: string) => {
    const form = new FormData()
    form.set('file', file)
    if (licence) form.set('licence', licence)
    return apiUpload<{ asset: SiteAssetView }>(`/api/sites/${id}/assets`, form).then((r) => r.asset)
  },
  removeAsset: (id: string, assetId: string) =>
    apiSend<{ assets: SiteAssetView[] }>(`/api/sites/${id}/assets/${assetId}`, 'DELETE'),
  publicDatabase: (
    publicId: string,
    databaseId: string,
    opts: { offset?: number; search?: string } = {},
  ) =>
    apiGet<{ table: PublicSiteTable }>(
      `/api/s/${publicId}/databases/${databaseId}`,
      Object.fromEntries(
        Object.entries({
          ...(opts.offset !== undefined ? { offset: String(opts.offset) } : {}),
          ...(opts.search !== undefined && opts.search !== '' ? { search: opts.search } : {}),
        }),
      ),
    ).then((r) => r.table),
  /**
   * A visitor's search. The 400 for a short query arrives as a `HubApiError` with `code`, so the
   * box can state the minimum instead of drawing an empty list that looks like a broken index.
   */
  publicSearch: (publicId: string, q: string) =>
    apiGet<SiteSearchView>(`/api/s/${publicId}/search`, { q }),
  /**
   * The public page, with the site's 404 kept as data rather than an error. A 404 that carries a
   * not-found body is the site's own page; a 404 without one is an address that answers nothing,
   * and the two must not look alike to a visitor or to a probe.
   */
  publicPageOrMiss: async (publicId: string, path?: string): Promise<PublicPageResult> => {
    const res = await hubFetch(
      `/api/s/${publicId}${path ? `?path=${encodeURIComponent(path)}` : ''}`,
    )
    if (res.status === 404) {
      const body = (await res.json().catch(() => null)) as { notFound?: PublicMissView } | null
      return body?.notFound ? { miss: body.notFound } : { unknown: true }
    }
    if (!res.ok) throw new Error(`public page answered ${res.status}`)
    return { page: (await res.json()) as PublicSiteView & { search?: { enabled: boolean } } }
  },
  nav: (id: string, language: string) => apiGet<SiteNavView>(`/api/sites/${id}/nav`, { language }),
  saveNav: (id: string, language: string, items: SiteNavItemView[]) =>
    apiSend<{ items: SiteNavItemView[] }>(`/api/sites/${id}/nav`, 'PATCH', { language, items }),
  redirects: (id: string) =>
    apiGet<{ redirects: SiteRedirectView[] }>(`/api/sites/${id}/redirects`).then(
      (r) => r.redirects,
    ),
  deleteRedirect: (id: string, from: string) =>
    apiSend<{ ok: boolean }>(
      `/api/sites/${id}/redirects?from=${encodeURIComponent(from)}`,
      'DELETE',
    ),
  notFoundText: (id: string) =>
    apiGet<{ body: string | null }>(`/api/sites/${id}/not-found`).then((r) => r.body ?? ''),
  saveNotFoundText: (id: string, body: string) =>
    apiSend<{ body: string }>(`/api/sites/${id}/not-found`, 'PATCH', { body }),
}

export interface SiteNavItemView {
  id: string
  parentId: string | null
  kind: 'page' | 'external' | 'group'
  target: string | null
  label: string
  position: number
}

export interface SiteNavView {
  items: (SiteNavItemView & { language: string })[]
  hidden: SiteNavItemView[]
  language: string
}

export interface SiteRedirectView {
  fromPath: string
  toPath: string
  createdAt: number
  reason: string
}
