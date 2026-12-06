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
  // No failing rules means no notices; the panel's own "all clear" state is what that photographs.
  notices: [],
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
  {
    id: 's-1',
    title: 'Field notes',
    mode: 'view',
    publicId: 'field-notes',
    publishedAt: 1,
    unpublishedAt: null,
    indexable: false,
    wiki: false,
    pageCount: 12,
    updatedAt: 1,
  },
  {
    id: 's-2',
    title: 'Handbook',
    mode: 'edit',
    publicId: null,
    publishedAt: null,
    unpublishedAt: null,
    indexable: false,
    wiki: false,
    pageCount: 4,
    updatedAt: 2,
  },
  {
    id: 's-3',
    title: 'Release log',
    mode: 'play',
    publicId: 'release-log',
    publishedAt: 3,
    unpublishedAt: null,
    indexable: true,
    wiki: true,
    pageCount: 31,
    updatedAt: 3,
  },
]
// One opened site, shaped like SiteView: the sheet reads editors, tree, databases and assets on
// mount, so a bare `{}` throws before anything renders.
const SITE_DETAIL = {
  id: 's-1',
  workspaceId: 'ws-1',
  rootPageId: 'page-1',
  title: 'Field notes',
  description: '',
  mode: 'view',
  theme: null,
  publicId: 'field-notes',
  publishedAt: 1,
  unpublishedAt: null,
  indexable: false,
  wiki: false,
  pageCount: 12,
  updatedAt: 1,
  pages: [],
  tree: [],
  broken: [],
  newPages: 0,
  editors: ['editor@example.com'],
  embedDomains: [],
  thirdParty: [],
  databases: [],
  assets: [],
  review: [],
}
// The detail sheet's nav panel reads three things on mount and maps over each: nav items plus the
// hidden set, the redirect list, and the not-found text. A shape missing `hidden` throws
// 'Cannot read properties of undefined (reading map)' inside SiteNavPanel and photographs a stack
// trace behind the sheet, so every one of the three carries content here rather than an empty `{}`.
const NAV_VIEW = {
  language: 'en',
  items: [
    {
      id: 'nav-1',
      parentId: null,
      kind: 'page',
      target: 'page-1',
      label: 'Field notes',
      position: 0,
      language: 'en',
    },
    {
      id: 'nav-2',
      parentId: null,
      kind: 'group',
      target: null,
      label: 'Archive',
      position: 1,
      language: 'en',
    },
    {
      id: 'nav-3',
      parentId: 'nav-2',
      kind: 'page',
      target: 'page-2',
      label: 'Handbook',
      position: 0,
      language: 'en',
    },
    {
      id: 'nav-4',
      parentId: null,
      kind: 'external',
      target: 'https://example.com',
      label: 'Elsewhere',
      position: 2,
      language: 'en',
    },
  ],
  hidden: [
    {
      id: 'nav-5',
      parentId: null,
      kind: 'page',
      target: 'page-3',
      label: 'Release log',
      position: 3,
      language: 'en',
    },
  ],
}
// Stored paths carry no leading slash: SiteNavPanel renders `/{fromPath} → /{toPath}`, so a fixture
// with a slash in front photographs a doubled '//' that the product never shows.
const REDIRECTS = [
  { fromPath: 'old-notes', toPath: 'field-notes', createdAt: 1, reason: 'renamed' },
  { fromPath: 'draft', toPath: 'handbook', createdAt: 2, reason: 'merged' },
]
const NOT_FOUND_TEXT = 'That page is not here. The menu has everything this site publishes.'
const LANGUAGES_REPORT = {
  languages: ['en', 'ar'],
  primaryLanguage: 'en',
  pages: [
    {
      pageId: 'page-1',
      title: 'Field notes',
      language: 'en',
      counterpartPageId: 'page-4',
      noTranslationNeeded: false,
    },
    {
      pageId: 'page-2',
      title: 'Handbook',
      language: 'en',
      counterpartPageId: null,
      noTranslationNeeded: false,
    },
  ],
  gaps: [],
  clear: true,
}
export const sitesApi: any = new Proxy(
  {
    detail: async () => SITE_DETAIL,
    nav: async () => NAV_VIEW,
    redirects: async () => REDIRECTS,
    notFoundText: async () => NOT_FOUND_TEXT,
    languages: async () => LANGUAGES_REPORT,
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

// A client API module imported by name has to exist as an export, or the render fails to build:
// esbuild resolves named imports before anything runs, so a missing name is a build failure and not
// an empty state. Every name here is one a page imports today; add the name when a page starts
// importing a new one. The Proxy answers any method with an empty object, which is the same shape
// the modules above give an unknown call.
const moduleStub = (): any => new Proxy({}, { get: () => async () => ({}) })
export const curriculumApi: any = moduleStub()
export const pagesRequest: any = moduleStub()
// `list` is mapped over by the panel, so it answers an array; the mutations answer an object.
// An empty list here is deliberate: the panel's empty state is the one that says what an inbound
// endpoint is for, and inventing endpoints would photograph a state nobody has.
export const inboundWebhooksApi: any = new Proxy(
  { list: async () => [] },
  { get: (target: any, key) => (key in target ? target[key] : async () => ({})) },
)
// The usage payload the Overview panel reads: a plan with a cap, three runs used, no drops. The
// banner only shows when runs were held back, so a drops-free payload is the ordinary month - the
// panel's own numbers are what should be photographed.
export async function fetchAutomationUsage(): Promise<unknown> {
  return {
    limit: 50,
    unreadable: false,
    used: 3,
    periodStart: '2026-12-01T00:00:00Z',
    resetAt: '2027-01-01T00:00:00Z',
    drops: [],
    perRule: [
      { ruleId: 'rule-digest', runs: 2 },
      { ruleId: 'rule-resurface', runs: 1 },
    ],
    enabled: { count: 2, cap: 20, unreadable: false },
  }
}
export async function loadAnalogyProgress(): Promise<unknown> {
  return {}
}
// The print view maps over blocks, so this one has to be an array rather than an object.
export async function fetchPageBlocks(): Promise<unknown[]> {
  return []
}
// Pure helpers a page imports by name. They take a view and answer a display value, so returning
// the neutral answer keeps the page on its own empty path instead of throwing.
export function runsFor(): number | null {
  return null
}
export function quotaBanner(): 'over' | 'unreadable' | null {
  return null
}
export async function saveAnalogyProgress(): Promise<unknown> {
  return {}
}
export async function createEndpoint(): Promise<unknown> {
  return {}
}
export async function deleteEndpoint(): Promise<unknown> {
  return {}
}
// Query keys are arrays: a cache key that is not an array is a different cache entry, not a crash,
// but keeping the real shape means the render exercises the same invalidation path.
const CURRICULUM_KEY_ROOT = ['curriculum'] as const
export const curriculumKeys: any = {
  all: CURRICULUM_KEY_ROOT,
  courses: () => [...CURRICULUM_KEY_ROOT, 'courses'],
  course: (id: number) => [...CURRICULUM_KEY_ROOT, 'course', id],
  lesson: (id: number) => [...CURRICULUM_KEY_ROOT, 'lesson', id],
  exam: (id: number) => [...CURRICULUM_KEY_ROOT, 'exam', id],
  certificate: (id: number) => [...CURRICULUM_KEY_ROOT, 'certificate', id],
}
// Both list endpoints are mapped over by the panel, so an array, not an object.
export async function listEndpoints(): Promise<unknown[]> {
  return []
}
export async function listDeliveries(): Promise<unknown[]> {
  return []
}
export async function rotateEndpoint(): Promise<unknown> {
  return {}
}
export async function setEndpointEnabled(): Promise<unknown> {
  return {}
}
export async function replayDelivery(): Promise<unknown> {
  return {}
}
