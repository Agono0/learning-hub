/**
 * Answers for every endpoint the page shell asks for.
 *
 * The shell mounts about twenty side panels, each fetching its own endpoint and reading a property
 * on the first render, so a bare `{}` answer unmounts the whole tree. Every entry below is shaped to
 * what its panel reads, and `GET /api/...` paths are matched on the path alone, with the query
 * checked only where one path serves two shapes (comments?scope=inline vs scope=footer).
 *
 * `?discover=1` switches every unlisted path to a recording probe (see `probe`), which is how this
 * table was derived; it is not a mode the harness is delivered in.
 */

type Json = unknown

const state = globalThis as unknown as {
  __requests?: { path: string; method: string }[]
  __misses?: string[]
  __access?: string[]
}

const ARRAY_METHODS = new Set([
  'map',
  'filter',
  'forEach',
  'slice',
  'concat',
  'find',
  'findIndex',
  'flatMap',
  'flat',
  'some',
  'every',
  'reduce',
  'join',
  'includes',
  'indexOf',
  'lastIndexOf',
  'sort',
  'reverse',
  'at',
  'push',
  'pop',
  'shift',
  'unshift',
  'splice',
  'toSorted',
])

function probe(path: string): unknown {
  const seen = (key: string) => {
    ;(state.__access ??= []).push(`${path}.${key}`)
  }
  return new Proxy(Object.create(null) as Record<string, unknown>, {
    get(_t, prop) {
      if (typeof prop === 'symbol') {
        if (prop === Symbol.iterator) return function* () {}
        if (prop === Symbol.toPrimitive) return () => ''
        return undefined
      }
      seen(prop)
      if (prop === 'then') return undefined
      if (prop === 'length') return 0
      if (prop === 'toFixed') return () => '0'
      if (prop === 'toString') return () => ''
      if (prop === 'replace') return (s: string) => s
      if (ARRAY_METHODS.has(prop)) {
        return (...args: unknown[]) => {
          if (prop === 'find' || prop === 'findIndex') return prop === 'find' ? undefined : -1
          if (prop === 'some' || prop === 'every' || prop === 'includes') return false
          if (prop === 'join') return ''
          if (prop === 'reduce') return args[1]
          if (prop === 'indexOf' || prop === 'lastIndexOf') return -1
          return []
        }
      }
      return probe(`${path}.${prop}`)
    },
  })
}

const now = 1_780_000_000_000
const ws = 'ws_demo000000000000001'
const pageId = 'pge_demo0000000000000001'
const childId = 'pge_demo0000000000000002'

const page = {
  id: pageId,
  workspaceId: ws,
  parentId: null,
  kind: 'doc',
  title: 'Photosynthesis: the light reactions',
  icon: '🌿',
  cover: null,
  properties: {},
  position: 'a0',
  locked: false,
  width: null,
  footer: null,
  headerDate: null,
  createdAt: now - 86_400_000,
  updatedAt: now,
  deletedAt: null,
  deletedRootId: null,
}

const child = {
  ...page,
  id: childId,
  parentId: pageId,
  title: 'The Calvin cycle',
  position: 'a1',
}

const markdown = `# Photosynthesis: the light reactions

Chlorophyll absorbs light most strongly in the blue and red bands, and the energy it captures drives
two photosystems in series.

- Photosystem II splits water and releases oxygen.
- The electron transport chain pumps protons into the thylakoid lumen.
- Photosystem I reduces NADP+ to NADPH.

The proton gradient then turns **ATP synthase**, and the cell banks the energy as ATP.

> A note on the name: the "dark reactions" are not reactions that happen in the dark.

## What to check

1. Where does the oxygen come from?
2. What carries the electrons between the two photosystems?

يشرح هذا القسم المرحلة الضوئية من عملية البناء الضوئي.
`

function block(
  id: string,
  position: string,
  text: string,
  type = 'paragraph',
  parentId: string | null = null,
) {
  return {
    id,
    pageId,
    parentId,
    type,
    props: {},
    text: [{ t: text }],
    position,
    createdAt: now - 86_400_000,
    updatedAt: now,
    deletedAt: null,
  }
}

const blocks = [
  block('blk_1', 'a0', 'Photosynthesis: the light reactions', 'heading'),
  block(
    'blk_2',
    'a1',
    'Chlorophyll absorbs light most strongly in the blue and red bands, and the energy it captures drives two photosystems in series.',
  ),
  block('blk_3', 'a2', 'Photosystem II splits water and releases oxygen.'),
  block('blk_4', 'a3', 'The electron transport chain pumps protons into the thylakoid lumen.'),
  block('blk_5', 'a4', 'Photosystem I reduces NADP+ to NADPH.'),
  block(
    'blk_6',
    'a5',
    'The proton gradient then turns ATP synthase, and the cell banks the energy as ATP.',
  ),
  block('blk_7', 'a6', 'يشرح هذا القسم المرحلة الضوئية من عملية البناء الضوئي.'),
]

const detail = {
  page,
  markdown,
  bodyError: null,
  legacyContent: null,
  legacyNoteId: null,
  backlinks: [{ sourcePageId: childId, title: child.title }],
}

type Row = {
  /** A path, or a pattern for the ones that carry an id. */
  match: (path: string, query: URLSearchParams) => boolean
  body: () => Json
}

const sub = (suffix: string) => (p: string) => p === `/api/pages/${pageId}${suffix}`
const isPage = (p: string) => p === `/api/pages/${pageId}`

const table: Row[] = [
  // The workspace and the tree.
  {
    match: (p) => p === '/api/workspaces',
    body: () => ({
      workspaces: [{ id: ws, name: 'Biology', deletedAt: null }],
      workspace: { id: ws, name: 'Biology', deletedAt: null },
    }),
  },
  { match: (p, q) => p === '/api/pages' && q.get('trash') === '1', body: () => ({ pages: [] }) },
  { match: (p, q) => p === '/api/pages' && q.has('q'), body: () => ({ pages: [page, child] }) },
  { match: (p) => p === '/api/pages', body: () => ({ pages: [page, child] }) },
  { match: (p) => isPage(p), body: () => detail },
  { match: (p) => p === `/api/pages/${pageId}/blocks`, body: () => ({ blocks }) },

  // The editor's neighbours: history, changes, workflow, reviews, comments.
  {
    match: (p) => p === `/api/pages/${pageId}/changes`,
    body: () => ({ digest: { decision: { show: false }, summary: null, uncountedVersions: 0 } }),
  },
  {
    match: (p) => p === `/api/pages/${pageId}/workflow`,
    body: () => ({
      status: { key: 'draft', label: '', labelKey: 'status.default.draft', color: 'neutral' },
      statuses: [
        { key: 'draft', label: '', labelKey: 'status.default.draft', color: 'neutral' },
        { key: 'in-review', label: '', labelKey: 'status.default.in-review', color: 'amber' },
        { key: 'approved', label: '', labelKey: 'status.default.approved', color: 'emerald' },
      ],
      review: null,
      iAmAuthor: true,
      iAmReviewer: false,
      verified: { state: 'none', until: null },
      freshness: { outdated: false, overdueDays: 0, intervalDays: 90 },
    }),
  },
  {
    match: (p) => p === '/api/reviews/rules',
    body: () => ({
      rule: { reviewerIds: [] },
      status: {
        rejected: [],
        approved: [],
        required: 2,
        satisfied: false,
        changedSinceApproval: false,
        blocksPublish: false,
      },
      me: null,
    }),
  },
  {
    match: (p, q) => p === `/api/pages/${pageId}/history`,
    body: () => ({ versions: [], hasMore: false }),
  },
  {
    match: (p, q) => p === `/api/pages/${pageId}/comments` && q.get('scope') === 'footer',
    body: () => ({ threads: [], discussion: [], count: 0 }),
  },
  { match: (p) => p === `/api/pages/${pageId}/comments`, body: () => ({ threads: [], count: 0 }) },
  { match: (p) => p === `/api/pages/${pageId}/suggestions`, body: () => ({ suggestions: [] }) },
  { match: (p) => p === `/api/pages/${pageId}/mentions`, body: () => ({ mentions: [] }) },
  { match: (p) => p === `/api/pages/${pageId}/permissions`, body: () => ({ people: [] }) },
  { match: (p) => p === `/api/pages/${pageId}/access-requests`, body: () => ({ requests: [] }) },
  { match: (p) => p === `/api/pages/${pageId}/guests`, body: () => ({ guests: [] }) },
  { match: (p) => p === `/api/pages/${pageId}/audit`, body: () => ({ entries: [] }) },
  { match: (p) => p === `/api/pages/${pageId}/slug`, body: () => ({ slugs: [] }) },
  { match: (p) => p === `/api/pages/${pageId}/links`, body: () => ({ links: [] }) },
  {
    match: (p) => p === `/api/pages/${pageId}/link-annotations`,
    body: () => ({ annotations: [] }),
  },
  {
    match: (p) => p === `/api/pages/${pageId}/relations-view`,
    body: () => ({ rows: [], edges: [] }),
  },
  { match: (p) => p === `/api/pages/${pageId}/related/hidden`, body: () => ({ hidden: [] }) },
  {
    match: (p) => p === `/api/pages/${pageId}/related`,
    body: () => ({ sections: [], pageCount: 0, empty: true }),
  },
  { match: (p) => p === `/api/pages/${pageId}/graph`, body: () => ({ nodes: [], edges: [] }) },

  // The panels that hang off the shell.
  {
    match: (p) => p === '/api/collab/live',
    body: () => ({ live: { active: false, peers: [], since: null } }),
  },
  { match: (p) => p === '/api/collab/presence', body: () => ({}) },
  { match: (p) => p === '/api/vault/files', body: () => ({ files: [], usage: [] }) },
  { match: (p) => p === '/api/vault/runs', body: () => ({ runs: [] }) },
  {
    match: (p) => p === '/api/periodic-notes',
    body: () => ({ pages: [], weekStart: '2026-11-30', period: { key: 'weekly-2026-W49' } }),
  },
  { match: (p) => p === '/api/note-tags', body: () => ({ tree: [] }) },
  { match: (p) => p === '/api/saved-searches', body: () => ({ searches: [] }) },
  { match: (p) => p === '/api/nav/pins', body: () => ({ pins: [] }) },
  { match: (p) => p === '/api/note-properties', body: () => ({ usage: [] }) },
  { match: (p) => p === `/api/note-properties/${pageId}`, body: () => ({ rows: [] }) },
  {
    match: (p) => p === '/api/pages/new-settings',
    body: () => ({ settings: { titleTemplate: 'Untitled' }, parents: [page], templates: [] }),
  },
  { match: (p) => p === '/api/templates', body: () => ({ templates: [] }) },
  {
    match: (p) => p === '/api/pages/learning-path/bottlenecks',
    body: () => ({ report: { threshold: 0, rows: [], note: null, cycleConcepts: [] } }),
  },
  { match: (p) => p === '/api/pages/learning-path', body: () => ({ targets: [], mastered: 0 }) },
  { match: (p) => p === '/api/pages/graph/insights', body: () => ({ cards: [], pages: 0 }) },
  {
    match: (p) => p === '/api/pages/graph/metrics',
    body: () => ({
      metrics: {
        nodes: 0,
        linkedNodes: 0,
        connections: 0,
        links: 0,
        averageClustering: 0,
        components: 0,
      },
      densityText: '0%',
      clusters: { topics: [], pairs: 0, singletons: 0 },
      bridges: [],
      bottlenecks: [],
      orphans: [],
      brokenLinks: [],
      crossPairs: [],
    }),
  },
  { match: (p) => p === '/api/pages/graph/syntheses', body: () => ({ rows: [], total: 0 }) },
  { match: (p) => p === '/api/collab/ops', body: () => ({ ops: [] }) },
  { match: (p) => p === '/api/collab/seed', body: () => ({ seeded: 0 }) },
  {
    match: (p) => p === '/api/home/layout',
    body: () => ({
      layout: [
        { kind: 'continue', visible: true },
        { kind: 'recent', visible: true },
      ],
      landing: null,
    }),
  },
  { match: (p) => p === '/api/pages/dead-ends', body: () => ({ deadEnds: [], exempt: [] }) },
  { match: (p) => /^\/api\/pages\/[^/]+\/external-links$/.test(p), body: () => ({ links: [] }) },
  {
    match: (p) => /^\/api\/pages\/[^/]+\/heading-anchors$/.test(p),
    body: () => ({ anchors: [], refused: [], limit: 50 }),
  },
  {
    match: (p) => p === '/api/pages/human-id',
    body: () => ({ format: null, counter: 0, inUse: 0, next: null }),
  },
  { match: (p) => p === '/api/home', body: () => ({ empty: true, sections: [] }) },
  // The home's arrangement panel reads this; the default order is the honest empty state.
  {
    match: (p) => p === '/api/home/layout',
    body: () => ({
      layout: [
        'continue',
        'today',
        'favorites',
        'recent',
        'catch-up',
        'reviews-due',
        'reminders',
      ].map((kind) => ({ kind, visible: true })),
      landing: null,
    }),
  },
  // AJ's panels: dead ends, the readable-id picker, and the page's external links, all empty.
  { match: (p) => p === '/api/pages/dead-ends', body: () => ({ deadEnds: [], exempt: [] }) },
  {
    match: (p) => p === '/api/pages/human-id',
    body: () => ({ format: null, counter: 0, inUse: 0 }),
  },
  { match: (p) => p.endsWith('/external-links'), body: () => ({ links: [] }) },
  // The page-open side panels, all in their honest empty state (shapes from the handlers).
  {
    match: (p) => p.endsWith('/heading-anchors'),
    body: () => ({ anchors: [], refused: [], limit: 50 }),
  },
  { match: (p) => p.endsWith('/audit'), body: () => ({ entries: [] }) },
  { match: (p) => p.endsWith('/history'), body: () => ({ versions: [], hasMore: false }) },
  { match: (p) => p.endsWith('/access-requests'), body: () => ({ requests: [] }) },
  { match: (p) => p.endsWith('/guests'), body: () => ({ guests: [] }) },
  { match: (p) => p.endsWith('/link-annotations'), body: () => ({ annotations: [] }) },
  { match: (p) => p.endsWith('/links'), body: () => ({ links: [] }) },
  { match: (p) => p.endsWith('/mentions'), body: () => ({ mentions: [] }) },
  {
    match: (p) => p.endsWith('/relations-view'),
    body: () => ({ rows: [], edges: [], mutualPairs: [] }),
  },
  { match: (p) => p.endsWith('/slug'), body: () => ({ slugs: [] }) },
  { match: (p) => p.endsWith('/suggestions'), body: () => ({ suggestions: [], pendingCount: 0 }) },
  {
    match: (p) => p === '/api/backup/schedule',
    body: () => ({
      schedule: {
        enabled: false,
        frequency: 'daily',
        hour: 3,
        keep: 7,
        destination: '/data/backups',
        nextRunAt: null,
      },
    }),
  },
  {
    match: (p) => p === '/api/backup/health',
    body: () => ({
      line: { kind: 'ok', lastBackupAt: null, bytes: 0, verify: null },
      banner: { show: false, days: 0 },
    }),
  },
]

export async function answer(path: string, method: string, _body?: unknown): Promise<Json> {
  ;(state.__requests ??= []).push({ path, method })
  const [clean, search] = path.split('?')
  const query = new URLSearchParams(search ?? '')
  if (method === 'GET') {
    for (const row of table) if (row.match(clean, query)) return row.body()
  }
  const discover = new URLSearchParams(location.search).get('discover') === '1'
  if (discover) return probe(clean)
  ;(state.__misses ??= []).push(`${method} ${clean}`)
  return {}
}
