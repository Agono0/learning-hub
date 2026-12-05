// Fixture answers for the client API modules, so a page renders its loaded state.
// A known method returns its fixture; anything else resolves to an empty object.
const FIXTURES: Record<string, unknown> = {
  exportContext: [
    {
      id: 'ws-1',
      name: 'Personal workspace',
      members: [
        { id: 'm-owner', displayName: 'Abdelrhman', role: 'owner' },
        { id: 'm-two', displayName: 'Second member', role: 'member' },
      ],
    },
  ],
  auditExports: [
    {
      at: Date.now() - 3 * 86_400_000,
      actor: 'Abdelrhman',
      range: { from: '2026-11-01', to: '2026-11-30', rows: 128 },
    },
  ],
  bundles: [],
  exportSchedule: { schedule: null, runs: [] },
}

const fallback = async () => ({})

export const l7 = new Proxy(FIXTURES, {
  get: (target, key: string) => {
    const hit = target[key]
    if (typeof hit === 'function') return hit
    if (hit !== undefined) return async () => hit
    return fallback
  },
})

export class L7Error extends Error {
  code?: string
}
export class HubApiError extends Error {
  status = 500
  detail: unknown = null
}
export type AuditExportRow = {
  at: number
  actor: string
  range?: { from?: string; to?: string; rows?: number }
}
export type ExportContext = {
  id: string
  name: string
  members: { id: string; displayName: string; role: string }[]
}
export type BundleView = {
  id: string
  kind: string
  pinned: boolean
  available: boolean
  createdAt: number
  expiresAt: number
}
export type ExportScheduleView = {
  enabled: boolean
  cadence: 'weekly' | 'monthly'
  weekday?: number
  dayOfMonth?: number
  hour: number
  nextRunAt?: number | null
  pausedReason?: string | null
} | null
export type ScheduleRunView = { id: string; status: string; ranAt: number }

// Any named client API module resolves every method to an empty fixture, so a page renders its
// empty state rather than failing to build.
// sitesApi.list must resolve an array: the page maps over it, so a bare `{}` throws
// '(list ?? []).map is not a function' and the whole render is blank.
// `SITES_FIXTURE=three` builds a list with rows in it, so a render can prove the floating add
// button does not sit on the last row. The default is the empty list.
declare const __SITES_FIXTURE__: string
const THREE_SITES = [
  { id: 's-1', title: 'Field notes', mode: 'view', publicId: 'field-notes', publishedAt: 1,
    unpublishedAt: null, indexable: false, wiki: false, pageCount: 12, updatedAt: 1 },
  { id: 's-2', title: 'Handbook', mode: 'edit', publicId: null, publishedAt: null,
    unpublishedAt: null, indexable: false, wiki: false, pageCount: 4, updatedAt: 2 },
  { id: 's-3', title: 'Release log', mode: 'play', publicId: 'release-log', publishedAt: 3,
    unpublishedAt: null, indexable: true, wiki: true, pageCount: 31, updatedAt: 3 },
]
// One opened site, shaped like SiteView: the sheet reads editors, tree, databases and assets on
// mount, so a bare `{}` throws before anything renders.
const SITE_DETAIL = {
  id: 's-1', workspaceId: 'ws-1', rootPageId: 'page-1', title: 'Field notes', description: '',
  mode: 'view', theme: null, publicId: 'field-notes', publishedAt: 1, unpublishedAt: null,
  indexable: false, wiki: false, pageCount: 12, updatedAt: 1, pages: [], tree: [], broken: [],
  newPages: 0, editors: ['editor@example.com'], embedDomains: [], thirdParty: [],
  databases: [], assets: [], review: [],
}
export const sitesApi: any = new Proxy(
  {
    detail: async () => SITE_DETAIL,
    // The sheet's panels read on mount; each needs its own empty shape or it throws.
    nav: async () => ({ items: [] }),
    redirects: async () => [],
    notFoundText: async () => '',
    languages: async () => ({ languages: ['en'], pages: [], gaps: [], missing: [] }),
    update: async () => SITE_DETAIL,
    rotate: async () => ({ site: SITE_DETAIL, link: '/s/field-notes' }),
    publish: async () => SITE_DETAIL,
    unpublish: async () => SITE_DETAIL,
    list: async () => {
      // `fail` photographs the list's own failure path (#2308): the callout and its retry.
      if (__SITES_FIXTURE__ === 'fail') throw new Error('fixture: sites list failed')
      return __SITES_FIXTURE__ === 'three' ? THREE_SITES : []
    },
  },
  { get: (target: any, key) => (key in target ? target[key] : async () => ({})) },
)
