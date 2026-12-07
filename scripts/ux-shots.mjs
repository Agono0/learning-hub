/**
 * UX-audit screenshot tool. This is an audit aid, not a test or build.
 * The dev server must be running (or starting) on localhost. Screenshots are
 * written outside the repository and are never committed.
 * Routes come from the app tree (every page.tsx under apps/web/app), at widths 360 and 1280, dark and light.
 *
 * RV-2: the sweep also shoots the states a plain load cannot reach. STATES declares per-route
 * states (a query string, a localStorage payload, a media-feature flag, a theme override) and
 * FIXTURES declares the seed data for the eight dynamic routes, both applied through the same
 * addInitScript path the theme seed uses. Shot file names carry the state
 * (`light-settings-360-ar.png`, `e-ink-settings-360.png`), and the manifest records which states
 * each route was shot in.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { isAbsolute, resolve, join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const DEFAULT_BASE = 'http://localhost:3000'
export const DEFAULT_OUT = resolve(tmpdir(), 'ux-shots')
export const WIDTHS = [360, 1280]
export const THEMES = ['dark', 'light']
export const NOT_FOUND = ['definitely-not-a-route', '404']

/**
 * Text that means the shot is not of the page. An unpaired production build answers every route
 * with the pairing screen, and a screenshot of that is a screenshot, not a render of the route.
 * A state may add its own `forbid` strings (a lesson shot that says "No lesson selected" never
 * reached the lesson).
 */
export const GATE_TEXTS = ['Pair this browser']

/**
 * What a route says when it has nothing to show, by route name. A seeded run (`--seeded`) fails any
 * shot of these routes that says it. The strings are the English catalog values the pages render
 * (packages/core/src/i18n/catalogs/lanes/courses-learner.ts and curriculum-mock.ts), read from the
 * catalogs and not from memory: cls.exam.noCourse, cls.lesson.none, cls.courses.starterTitle,
 * cls.courses.customTitle (both only in the empty list), cls.courses.loadError, cls.mock.noCourses.
 */
export const ROUTE_FORBID = {
  courses: [
    'Start in one click with the built-in starter library',
    'Or build a custom course on any topic',
    'Could not load courses',
  ],
  'courses-course': ['No course selected'],
  'courses-lesson': ['No lesson selected'],
  curriculum: ['No courses yet. Generate one.'],
}

/**
 * The query a seeded run puts on the plain shot of a route that reads ?id=. Without an id these
 * pages can only show their empty state, so a seeded shot of them has to carry the seeded row.
 */
export function seededQuery(name, seeded) {
  if (!seeded) return ''
  if (name === 'courses-course') return `id=${seeded.courseId}`
  if (name === 'courses-lesson') return `id=${seeded.lessonId}`
  return ''
}

/** The ids file seed-harness-data.ts writes, checked before a run trusts it. */
export function parseSeeded(text) {
  const data = JSON.parse(text)
  for (const key of ['courseId', 'lessonId']) {
    if (!Number.isInteger(data[key]) || data[key] < 1)
      throw new Error(`the seeded ids file has no usable ${key}`)
  }
  return { courseId: data.courseId, lessonId: data.lessonId }
}

/** The first gate or forbidden string found in the page text, or null when the page is the page. */
export function pageProblem(text, forbid = []) {
  const body = String(text ?? '')
  if (body.trim() === '') return 'the page is empty'
  for (const needle of [...GATE_TEXTS, ...forbid]) {
    if (body.includes(needle)) return `the page shows "${needle}"`
  }
  return null
}
export const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../apps/web/app')
export const MANIFEST_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../docs/render-shots.json',
)
const PAGE_FILES = ['page.tsx', 'page.jsx', 'page.js']
const DYNAMIC_SAMPLE = 'sample'

/**
 * The states a plain load cannot reach (RV-2), keyed by route name. A state descriptor is:
 *   state    required label; goes into the file name and the manifest, lowercase-kebab.
 *   query    appended to the route URL (only states the route actually reads belong here).
 *   storage  extra localStorage entries, values already serialized (useStoredSetting parses JSON).
 *   fetch    fetch-stub rules [{ match, body, status? }] for this shot only; a URL whose path
 *            contains `match` is answered with `body` as JSON. Stubbed payloads are invented:
 *            keep them shaped by the component's own types and say so in the PR body.
 *   media    'reduce' shoots the route in a context with reducedMotion: 'reduce'.
 *   theme    'e-ink' overrides the theme axis: one shot per width under html.theme-e-ink, named
 *            for it. The app's THEME_INIT_SCRIPT resolves lh-theme 'e-ink' the same way.
 *   scroll   a fraction 0..1: stay scrolled to that share of the page height and shoot the
 *            viewport only, so a scroll-triggered reveal is judged where it landed (RV-7).
 *   locale   'ar' seeds language.locale as JSON and shoots dir=rtl. The served app registers the
 *            Arabic catalog at boot (lib/api.ts: registerCatalog('ar', arabicCatalog)); without a
 *            real server the page renders English with RTL layout, which is the harness trap
 *            docs/render-verification.md names, not a translation bug.
 *   path     replaces the route's URL path for this shot (a dynamic route's numeric sample).
 *   pdf      true also writes `<shot name>.pdf` from the same page under print media, after the
 *            PNG: the print layout as paper sees it, not the screen.
 * A fetch body may carry "@now+MS" / "@now-MS" strings; they become ISO times at request time, so a
 * timer fixture is mid-run whenever the shot is taken.
 * States shoot at every width and both themes unless `theme` overrides the theme axis.
 */

// /exam-sim/sitting?attempt=1 with the attempt read stubbed: a running sitting, half the time left.
// Shapes follow SittingResponse in ExamSittingStudio.tsx; the payload is invented. The integrity and
// oral reads are not stubbed and fail open, which the component documents.
const SITTING_STUB = [
  {
    match: '/api/exam-attempts?id=1',
    body: {
      attempt: {
        id: 1,
        profileId: 1,
        profileVersion: 1,
        status: 'running',
        startedAt: '@now-1800000',
        endsAt: '@now+1800000',
        submittedAt: null,
        score: null,
        passed: null,
        bandNameEn: null,
        bandNameAr: null,
        answers: [],
      },
      profile: { nameEn: 'Physics mock', nameAr: 'اختبار الفيزياء', language: 'en' },
      sections: [{ id: 's1', nameEn: 'Mechanics', nameAr: 'الميكانيكا', lockOnLeave: false }],
      paper: {
        seed: 1,
        order: ['s1'],
        sections: [
          {
            id: 's1',
            questions: [
              {
                cardId: 101,
                sectionId: 's1',
                type: 'mcq',
                prompt: 'What does a net force change?',
                options: ['Its motion', 'Its mass', 'Its colour'],
              },
              {
                cardId: 102,
                sectionId: 's1',
                type: 'mcq',
                prompt: 'A 2 kg cart is pushed with 6 N. What is its acceleration?',
                options: ['3 m/s²', '12 m/s²', '0.3 m/s²'],
              },
            ],
          },
        ],
        report: null,
      },
    },
  },
]

// /print with the card and deck reads stubbed (app/print/page.tsx reads { cards } and { decks }).
const PRINT_STUB = [
  {
    match: '/api/cards',
    body: {
      cards: [
        {
          id: 1,
          type: 'basic',
          content: { front: 'What does a net force change?', back: "An object's motion." },
        },
        { id: 2, type: 'basic', content: { front: 'Unit of force?', back: 'The newton (N).' } },
        { id: 3, type: 'basic', content: { front: 'ما هي وحدة القوة؟', back: 'النيوتن.' } },
      ],
    },
  },
  { match: '/api/decks', body: { decks: [{ id: 1, name: 'Physics 101' }] } },
]

// S39: the populated answers for seven /settings/* routes. The payloads are invented and shaped by
// each panel's own types (the same fixtures as apps/web/render-preview/settings-states.html). The
// first rule whose `match` is in the URL answers, so the longer paths come first.
const SETTINGS_POPULATED_FETCH = [
  {
    match: '/api/webhooks/inbound',
    body: {
      endpoints: [
        {
          id: 'i1',
          workspaceId: 'ws-1',
          label: 'GitHub releases',
          scheme: 'signature',
          enabled: true,
          lastCalledAt: 1796380000000,
          lastStatus: 'accepted',
          createdAt: 1795000000000,
        },
      ],
    },
  },
  {
    match: '/api/webhooks',
    body: {
      endpoints: [
        {
          id: 'w1',
          workspaceId: 'ws-1',
          url: 'https://hooks.example.com/learning-hub',
          events: ['page.published', 'deck.updated'],
          enabled: true,
          failureCount: 0,
          failingSince: null,
          disabledAt: null,
          disabledReason: null,
          lastDeliveryAt: 1796380000000,
          lastFailureReason: null,
          rotating: false,
          secretPrevExpiresAt: null,
          health: 'healthy',
        },
      ],
    },
  },
  {
    match: '/api/workspace/tokens',
    body: {
      tokens: [
        {
          id: 't1',
          label: 'CI exporter',
          capabilities: ['pages.read', 'pages.export'],
          createdAt: '2026-11-10T09:00:00.000Z',
          expiresAt: '2027-01-10T09:00:00.000Z',
          revokedAt: null,
          overlapEndsAt: null,
          lastUsedAt: '2026-12-03T22:00:00.000Z',
        },
      ],
      states: { t1: 'active' },
      offerable: ['pages.read', 'pages.export', 'decks.read', 'decks.write'],
    },
  },
  {
    match: '/api/workspaces',
    body: { workspaces: [{ id: 'ws-1', name: 'Aqsa Learning', guestSessionsEnabled: true }] },
  },
  {
    match: '/api/admin/members',
    body: {
      selfMemberId: 'm-1',
      members: [
        { id: 'm-1', displayName: 'Ag Lok', role: 'owner' },
        { id: 'm-2', displayName: 'Mona Adel', role: 'admin' },
      ],
    },
  },
  {
    match: '/api/admin/settings',
    body: {
      registry: [],
      values: [
        {
          key: 'security.twoFactor',
          value: { required: true, graceDays: 14, graceEndsOn: '2026-12-20', setBy: 'm-1' },
        },
        {
          key: 'security.ipAllowlist',
          value: { entries: [{ cidr: '203.0.113.0/24', label: 'Cairo office' }] },
        },
        { key: 'billingSellerLegalName', value: 'Aqsa Learning LLC' },
        { key: 'billingSellerAddress', value: '12 Nile Corniche, Cairo' },
        { key: 'billingSellerRegistration', value: 'CR 118822' },
        { key: 'billingSellerContact', value: 'billing@aqsa.example' },
      ],
    },
  },
  {
    match: '/api/billing/settings',
    body: {
      workspaceId: 'ws-1',
      currency: 'EGP',
      timeZone: 'Africa/Cairo',
      currencyEditable: true,
      invoiceCount: 3,
    },
  },
  { match: '/api/journal/privacy', body: { searchEnabled: true, noticeSeen: true } },
  {
    match: '/api/devices/pairing',
    body: {
      devices: [
        {
          deviceId: 'd1',
          name: "Ag's Pixel 8",
          platform: 'android',
          appVersion: '0.9.4',
          fingerprint: 'A1B2 C3D4 E5F6 0718',
          pairedAt: '2026-11-02T08:00:00.000Z',
          lastSeenAt: '2026-12-04T17:20:00.000Z',
        },
      ],
    },
  },
  {
    match: '/api/decks',
    body: {
      decks: [
        { id: 1, name: 'Physics 101' },
        { id: 2, name: 'Organic chemistry' },
      ],
    },
  },
]
// The billing page reads the active workspace id from storage.
const SETTINGS_POPULATED_STORAGE = { 'pages-active-workspace': 'ws-1' }

const settingsStates = () => [
  { state: 'populated', fetch: SETTINGS_POPULATED_FETCH, storage: SETTINGS_POPULATED_STORAGE },
  {
    state: 'populated-ar',
    locale: 'ar',
    fetch: SETTINGS_POPULATED_FETCH,
    storage: SETTINGS_POPULATED_STORAGE,
  },
  {
    state: 'populated-reduced-motion',
    media: 'reduce',
    fetch: SETTINGS_POPULATED_FETCH,
    storage: SETTINGS_POPULATED_STORAGE,
  },
]

export const STATES = {
  // RV-5. The sitting mid-timer, and the same screen at reduced motion (a stray animation costs an
  // exam-taker time). Neither was rendered when these entries were written.
  'exam-sim-sitting': [
    { state: 'mid-timer', query: 'attempt=1', fetch: SITTING_STUB },
    { state: 'mid-timer-reduced-motion', query: 'attempt=1', fetch: SITTING_STUB, media: 'reduce' },
  ],
  // RV-5. /print as a sheet of paper: the screen shot plus a PDF under print media.
  print: [{ state: 'sheet', query: 'deckId=1', fetch: PRINT_STUB, pdf: true }],
  // RV-4. The book reader on a numeric id; the plain sweep route uses 'sample' and shows only the
  // invalid-address alert (ReaderBookRoute.tsx). The fixture on this route answers /api/reading/.
  'reading-book-sample': [{ state: 'numeric-id', path: 'reading/book/1' }],
  // The invite, shared-course and raid screens read their token or id from the query, not from a
  // path segment (invite/detail, courses/shared/detail, community/raid/detail). Without it the page
  // makes no request and the fixture is never used, so each gets one state that carries it.
  'invite-detail': [{ state: 'with-token', query: 'token=sample' }],
  'courses-shared-detail': [{ state: 'with-token', query: 'token=sample' }],
  'community-raid-detail': [{ state: 'with-id', query: 'id=sample' }],
  settings: [
    { state: 'e-ink', theme: 'e-ink' },
    { state: 'reduced-motion', media: 'reduce' },
    { state: 'ar', locale: 'ar' },
  ],
  'settings-capture': settingsStates(),
  'settings-privacy': settingsStates(),
  'settings-storage': settingsStates(),
  'settings-devices': settingsStates(),
  'settings-security': settingsStates(),
  'settings-billing': settingsStates(),
  'settings-developer': settingsStates(),
  // RV-7: the scroll-reveal routes (useGsapReveal, gated on motionOK). reduced-motion must show the
  // final composed layout, never an empty container; palace-3d adds the scrolled shot, because
  // the reveal is scroll-triggered and the plain sweep scrolls back to the top before it shoots.
  canvas: [{ state: 'reduced-motion', media: 'reduce' }],
  'palace-3d': [
    { state: 'reduced-motion', media: 'reduce' },
    { state: 'scrolled', scroll: 0.5 },
  ],
  palace: [{ state: 'reduced-motion', media: 'reduce' }],
  graph: [{ state: 'reduced-motion', media: 'reduce' }],
  curriculum: [{ state: 'reduced-motion', media: 'reduce' }],
  practice: [
    // /practice without cardIds is the empty queue (app/practice/page.tsx: the ids.length === 0
    // branch renders EmptyState). The default shot is this state; naming it keeps the verdict row
    // honest about which state was judged.
    { state: 'empty' },
    // /practice?cardIds=101,102 with the queue stubbed: one real card, mid-run.
    {
      state: 'card',
      query: 'cardIds=101,102',
      fetch: [
        {
          match: '/api/review/practice',
          body: {
            ok: true,
            card: { id: 101, front: 'What does a net force change?', back: "An object's motion." },
            run: {
              cardId: 101,
              status: 'active',
              statusLine: null,
              chrome: 'pretend',
              intervals: [
                {
                  grade: 'good',
                  dueAt: '2027-01-02T00:00:00.000Z',
                  scheduledDays: 1,
                  label: '1d',
                  pretend: true,
                },
                {
                  grade: 'easy',
                  dueAt: '2027-01-05T00:00:00.000Z',
                  scheduledDays: 4,
                  label: '4d',
                  pretend: true,
                },
              ],
              countsTowardStats: false,
            },
            realHref: '/review',
          },
        },
      ],
    },
  ],
}

/**
 * The dynamic routes cannot be shot without seed data (RV-2). Each fixture is seeded through the
 * same addInitScript path as the theme: localStorage entries plus a window.fetch wrapper that
 * answers the route's own API reads with a payload shaped by the component's types (sources:
 * public-reader-entry.tsx for /api/public/pages, fixtures-reader.js for /api/reading/<id>/book,
 * and the view interfaces next to each route's component for the rest). The payloads are invented;
 * the shapes are not.
 *
 * A fixture applies to the route's plain shot as well as to its states: a route that declares one
 * is shot in a context of its own with the stub installed (see `plainSeed`). It used to be that a
 * fixture only reached a state shot, so a route with no STATES entry was shot against the real
 * API with a synthetic address and the declared payload was dead code - p-sample, share-sample,
 * reading-sample and s-sample were all photographed as their refusal or empty state while the
 * manifest read as though the payload had been rendered.
 *
 * reading/book/sample: the page refuses a non-numeric id before it fetches
 * (app/reading/book/[id]/ReaderBookRoute.tsx), so the fixture is wired but the shot is the
 * invalid-address alert until the sweep learns a numeric sample.
 */
/**
 * The ids the pages stubs answer for. Nothing real: the three pages screens only need something to
 * ask the API for, and the payload shapes are the components' own types (Page, StoredPageDetail,
 * Block from packages/core).
 */
const SAMPLE_WORKSPACE = 'ws-render-sample'
const SAMPLE_PAGE = 'pg-render-sample'
const SAMPLE_AT = 1_767_225_600_000

const SAMPLE_PAGE_ROW = {
  id: SAMPLE_PAGE,
  workspaceId: SAMPLE_WORKSPACE,
  parentId: null,
  kind: 'doc',
  title: 'Week 3 - Forces and motion',
  icon: null,
  cover: null,
  properties: {},
  position: 'a0',
  locked: false,
  width: null,
  createdAt: SAMPLE_AT,
  updatedAt: SAMPLE_AT,
  deletedAt: null,
  deletedRootId: null,
}

const SAMPLE_BLOCKS = [
  {
    id: 'blk-render-1',
    pageId: SAMPLE_PAGE,
    parentId: null,
    type: 'heading',
    props: { level: 1 },
    text: [{ t: 'Week 3 - Forces and motion' }],
    position: 'a0',
    createdAt: SAMPLE_AT,
    updatedAt: SAMPLE_AT,
    deletedAt: null,
  },
  {
    id: 'blk-render-2',
    pageId: SAMPLE_PAGE,
    parentId: null,
    type: 'paragraph',
    props: {},
    text: [
      {
        t: 'A body keeps moving unless a force acts on it. This page collects the worked examples from week 3.',
      },
    ],
    position: 'a1',
    createdAt: SAMPLE_AT,
    updatedAt: SAMPLE_AT,
    deletedAt: null,
  },
  {
    id: 'blk-render-3',
    pageId: SAMPLE_PAGE,
    parentId: null,
    type: 'bulleted',
    props: {},
    text: [{ t: 'A push and a pull are both forces.' }],
    position: 'a2',
    createdAt: SAMPLE_AT,
    updatedAt: SAMPLE_AT,
    deletedAt: null,
  },
]

const SAMPLE_DETAIL = {
  page: SAMPLE_PAGE_ROW,
  markdown: '# Week 3 - Forces and motion. A body keeps moving unless a force acts on it.',
  bodyError: null,
  legacyContent: null,
  legacyNoteId: null,
  backlinks: [],
}

/**
 * The seed for the three pages screens (pages/canvas, pages/designer, pages/print).
 *
 * All three take the workspace id from localStorage (`pages-active-workspace`, written by the pages
 * workspace screen) and the page id from the query, and all three return before making a single
 * request when either is missing: the designer then shows `blocks.loading` for as long as the tab
 * is open, and the print view shows a blank sheet. Neither says why. The stub answers the routes
 * they call, most specific first, because a rule matches on a substring of the URL.
 */
function pagesFixture() {
  return {
    query: `pageId=${SAMPLE_PAGE}`,
    storage: { 'pages-active-workspace': SAMPLE_WORKSPACE },
    fetch: [
      { match: '/api/note-tags', body: { tree: [] } },
      { match: `/api/pages/${SAMPLE_PAGE}/blocks`, body: { blocks: SAMPLE_BLOCKS } },
      {
        match: `/api/pages/${SAMPLE_PAGE}/link-access`,
        body: { link: { state: 'private', address: null } },
      },
      { match: `/api/pages/${SAMPLE_PAGE}`, body: SAMPLE_DETAIL },
      { match: '/api/pages?', body: { pages: [SAMPLE_PAGE_ROW] } },
    ],
  }
}

export const FIXTURES = {
  'pages-canvas': pagesFixture(),
  'pages-designer': pagesFixture(),
  'pages-print': pagesFixture(),
  'p-sample': {
    fetch: [
      {
        match: '/api/public/pages/',
        body: {
          page: {
            title: 'Week 3 — Forces and motion',
            icon: null,
            coverUrl: null,
            properties: [{ key: 'unit', label: 'Unit', value: 'Physics' }],
            blocks: [
              {
                id: 'b1',
                type: 'paragraph',
                props: {},
                spans: [
                  {
                    t: 'A body keeps moving unless a force acts on it. This page collects the worked examples from week 3.',
                  },
                ],
                children: [],
              },
              {
                id: 'b2',
                type: 'heading',
                props: { level: 2 },
                spans: [{ t: 'Worked examples' }],
                children: [],
              },
              {
                id: 'b3',
                type: 'paragraph',
                props: {},
                spans: [{ t: 'Example 1: a cart of 2 kg pushed with 6 N accelerates at 3 m/s².' }],
                children: [],
              },
            ],
            privateBlockCount: 0,
            empty: false,
          },
          meta: {
            title: 'Week 3 — Forces and motion',
            description: 'Week 3 of the physics unit',
            image: null,
            robots: 'noindex',
          },
          children: [],
          searchIndex: false,
          updatedAt: 1_764_000_000_000,
          guest: { allows: true },
          member: false,
        },
      },
    ],
  },
  'share-sample': {
    fetch: [
      {
        match: '/api/share/',
        body: {
          title: 'Week 3 review sheet',
          workspaceName: 'Physics 101',
          text: [
            'A body keeps moving unless a force acts on it.',
            'Example 1: a cart of 2 kg pushed with 6 N accelerates at 3 m/s².',
          ],
          direction: 'ltr',
          role: 'viewer',
          capabilities: [],
        },
      },
    ],
  },
  'invite-detail': {
    fetch: [
      {
        match: '/api/invites/',
        body: {
          state: 'acceptable',
          workspaceName: 'Physics 101',
          role: 'editor',
          inviterName: 'Mariam',
          email: 'mariam@example.com',
          expiresAt: '2027-01-01T00:00:00.000Z',
        },
      },
    ],
  },
  'courses-shared-detail': {
    fetch: [
      {
        match: '/api/courses/shared/',
        body: {
          preview: {
            title: 'Physics 101',
            subtitle: 'Mechanics',
            description: 'The first semester of mechanics, from forces to energy.',
            level: 'beginner',
            language: 'en',
            estHours: 12,
            units: [
              { title: 'Forces', lessonCount: 6 },
              { title: 'Energy', lessonCount: 5 },
            ],
          },
          access: { canReadPreview: true, canEnrol: false, needsInvite: false, needsAccount: true },
        },
      },
    ],
  },
  'reading-sample': {
    fetch: [
      {
        match: '/api/reading/',
        body: {
          source: {
            id: 1,
            title: 'Forces and motion',
            kind: 'pdf',
            content:
              'A body keeps moving unless a force acts on it. Worked examples from week 3 follow.',
          },
          title: 'Forces and motion',
        },
      },
    ],
  },
  'reading-book-sample': {
    fetch: [
      {
        match: '/api/reading/',
        body: {
          sourceId: 1,
          book: {
            title: 'Forces and motion',
            author: 'Physics 101',
            direction: 'ltr',
            detectedDirection: 'ltr',
            directionPreference: 'auto',
            chapters: [
              {
                id: 'ch-1',
                title: 'Arrival',
                markdown:
                  '# Arrival\n\nA body keeps moving unless a force acts on it.\n\n## Worked examples\n\nExample 1: a cart of 2 kg pushed with 6 N accelerates at 3 m/s².',
              },
            ],
          },
        },
      },
    ],
  },
  'community-raid-detail': {
    fetch: [
      {
        match: '/api/raids/',
        body: {
          id: 'sample',
          status: 'active',
          limit: 50,
          joined: 12,
          placesLeft: 38,
          open: true,
          target: 1000,
          total: 420,
          remaining: 580,
          percent: 42,
          endsAt: '2027-01-01T00:00:00.000Z',
        },
      },
    ],
  },
  's-sample': {
    fetch: [
      {
        match: '/api/s/',
        body: {
          page: {
            site: {
              publicId: 'sample',
              title: 'Physics 101',
              description: 'The public physics notebook.',
              mode: 'view',
              language: 'en',
              wiki: false,
              indexable: false,
              nav: [],
              embedDomains: [],
              blockedEmbeds: [],
              database: null,
              page: {
                slug: '',
                title: 'Forces and motion',
                markdown: '# Forces and motion\n\nA body keeps moving unless a force acts on it.',
                depth: 0,
                review: { state: 'verified', verifiedAt: null, verifiedBy: null },
              },
              maskedTitles: [],
            },
            search: { enabled: false },
          },
        },
      },
    ],
  },
}

/** Turn app-directory segments into the URL segments a browser would request. */
export function routeSegments(dirSegments) {
  const out = []
  for (const segment of dirSegments) {
    if (/^\(.*\)$/.test(segment) || segment.startsWith('@')) continue // route group or slot
    if (/^\[\[\.\.\..+\]\]$/.test(segment)) continue // optional catch-all: the bare route
    if (/^\[.+\]$/.test(segment)) {
      out.push(DYNAMIC_SAMPLE)
      continue
    }
    out.push(segment)
  }
  return out
}

/** One [route, name, pageFile] row per page file in the app tree, sorted by route, plus the 404 probe. */
export function discoverRoutes(appRoot = APP_ROOT) {
  const found = new Map()
  const walk = (dir, segments) => {
    const entries = readdirSync(dir, { withFileTypes: true })
    const page = PAGE_FILES.find((file) => entries.some((e) => e.isFile() && e.name === file))
    if (page) {
      const route = routeSegments(segments).join('/')
      if (!found.has(route)) found.set(route, join(dir, page))
    }
    for (const entry of entries)
      if (entry.isDirectory() && !entry.name.startsWith('_') && entry.name !== 'node_modules')
        walk(join(dir, entry.name), [...segments, entry.name])
  }
  walk(appRoot, [])
  const rows = [...found.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([route, file]) => [route, route === '' ? 'dashboard' : route.replaceAll('/', '-'), file])
  rows.push([...NOT_FOUND, null])
  return rows
}

export function totalShots(routes, widths = WIDTHS, themes = THEMES, statesTable = STATES) {
  let total = routes.length * widths.length * themes.length
  for (const [, name] of routes) {
    for (const state of statesTable[name] ?? []) {
      // A theme-overriding state (e-ink) shoots once per width, not once per theme.
      total += widths.length * (state.theme ? 1 : themes.length)
    }
  }
  return total
}

export function shotName(name, width, theme, state) {
  // A state that replaces the theme (e-ink) is already named by the theme slot.
  const suffix = state && state !== theme ? `-${state}` : ''
  return `${theme}-${name}-${width}${suffix}`
}

export function summaryLine(routes, widths = WIDTHS, themes = THEMES, statesTable = STATES) {
  return `${routes.length} routes, ${totalShots(routes, widths, themes, statesTable)} shots`
}

/** Pick a subset by comma-separated route names or a count taken evenly across the sorted inventory. */
export function selectRoutes(routes, { only, limit } = {}) {
  if (only?.length) {
    const wanted = new Set(only)
    const picked = routes.filter(([route, name]) => wanted.has(name) || wanted.has(route))
    const missing = only.filter((w) => !picked.some(([route, name]) => name === w || route === w))
    if (missing.length) throw new Error(`unknown routes: ${missing.join(', ')}`)
    return picked
  }
  if (limit && limit < routes.length) {
    const pages = routes.filter(([, name]) => name !== '404')
    const step = pages.length / Math.max(1, limit - 1)
    const picked = []
    for (let i = 0; i < limit - 1; i++)
      picked.push(pages[Math.min(pages.length - 1, Math.floor(i * step))])
    picked.push(routes.find(([, name]) => name === '404'))
    return [...new Set(picked)]
  }
  return routes
}

export function routeInventoryErrors(routes, appRoot = APP_ROOT) {
  const live = new Set(discoverRoutes(appRoot).map(([route]) => route))
  return routes
    .filter(([, name]) => name !== '404')
    .filter(([route]) => !live.has(route))
    .map(([route, name]) => `${route || '/'} (${name}) has no app page file`)
}

/** The STATES and FIXTURES tables must name routes that exist and labels that fit a file name. */
export function stateInventoryErrors(routes, statesTable = STATES, fixtures = FIXTURES) {
  const names = new Set(routes.map(([, name]) => name))
  const errors = []
  for (const [name, list] of Object.entries(statesTable)) {
    if (!names.has(name)) {
      errors.push(`STATES.${name} has no route in the inventory`)
      continue
    }
    for (const state of list) {
      if (!state || typeof state.state !== 'string' || !state.state) {
        errors.push(`STATES.${name} has a state with no label`)
      } else if (!/^[a-z0-9-]+$/.test(state.state)) {
        errors.push(
          `STATES.${name}.${state.state}: the label must be lowercase-kebab for file names`,
        )
      }
    }
  }
  for (const name of Object.keys(fixtures)) {
    if (!names.has(name)) errors.push(`FIXTURES.${name} has no route in the inventory`)
  }
  for (const name of Object.keys(ROUTE_FORBID)) {
    if (!names.has(name)) errors.push(`ROUTE_FORBID.${name} has no route in the inventory`)
  }
  return errors
}

/** RV-1's manifest keeps scalar arrays on one line; keep that style so diffs stay reviewable. */
export function stringifyManifest(value) {
  return JSON.stringify(value, null, 2).replace(
    /"(\w+)": \[\n((?:\s+[^\[{\]\n][^\[{\n]*,?\n)+?)\s+\]/g,
    (whole, key, body) => {
      const items = body
        .trim()
        .split(/,\n/)
        .map((line) => line.trim().replace(/,$/, ''))
      if (items.every((item) => !/^[\[{]/.test(item))) return `"${key}": [${items.join(', ')}]`
      return whole
    },
  )
}

function gitOut(args, cwd) {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return ''
  }
}

/**
 * Build the manifest. A verdict is only ever carried over when the page file hash is unchanged, so an
 * edited page falls back to "unrun" until someone looks at it again; the recorded states follow the
 * same rule. The script itself writes "captured" or "failed", never "pass": a pass is a person
 * reading the pixels.
 */
export function buildManifest(
  routes,
  {
    previous,
    results = {},
    resultsStates = {},
    errors = {},
    commit = '',
    appRoot = APP_ROOT,
    widths = WIDTHS,
    themes = THEMES,
    statesTable = STATES,
  } = {},
) {
  const old = new Map(
    (previous?.routes ?? []).map((row) => [row.route === '/' ? '' : row.route, row]),
  )
  const rows = routes.map(([route, name, file]) => {
    const currentSha = file ? gitOut(['hash-object', file], dirname(file)) : 'none'
    const prior = old.get(route)
    // Whether this run shot the route at all. A run that shoots four routes must leave the other 266
    // rows exactly as they were: rewriting them is how a failed sweep used to erase a manifest
    // (RV-11), and how a subset run turned every row it did not touch into an unrun one.
    const shot = Object.prototype.hasOwnProperty.call(results, name)
    const priorStates = Array.isArray(prior?.states) ? prior.states : []
    const priorWidths = Array.isArray(prior?.widths) ? prior.widths : []
    const priorThemes = Array.isArray(prior?.themes) ? prior.themes : []
    // A row keeps the widths and themes it was actually rendered at: a route seen only at 360 must
    // not read as seen at 1280 because the generator's default list is wider.
    const rowWidths =
      shot && results[name] !== 'failed'
        ? widths
        : priorWidths.length > 0
          ? priorWidths.filter((width) => widths.includes(width)).length > 0
            ? priorWidths.filter((width) => widths.includes(width))
            : priorWidths
          : widths
    const rowThemes = shot ? themes : priorThemes.length > 0 ? priorThemes : themes
    // A row's sha names the page its verdict describes. A row nobody shot keeps the old one even when
    // the file changed: moving it to the current bytes would make the row claim a render of a page
    // nobody looked at, which is exactly the mismatch the render gate reads.
    const rowSha = shot ? currentSha : (prior?.sha ?? currentSha)
    const row = {
      route: route || '/',
      name,
      sha: rowSha,
      widths: rowWidths,
      themes: rowThemes,
      verdict: shot ? results[name] : (prior?.verdict ?? 'unrun'),
      states: priorStates,
    }
    if (!shot && prior?.reason) row.reason = prior.reason
    if (shot && results[name] === 'failed' && errors[name]) row.error = errors[name]
    const nextStates = resultsStates[name]?.length
      ? [...new Set([...priorStates, ...resultsStates[name]])].sort()
      : priorStates
    row.states = nextStates
    return row
  })
  return {
    generated: 'scripts/ux-shots.mjs',
    commit,
    shots: totalShots(routes, widths, themes, statesTable),
    // A row's state text can read "harness capture, not a route shot": a frame of the page
    // mounted from apps/web/render-preview, taken when the route itself could not be shot.
    notes: [
      'A state that says "harness capture, not a route shot" is a frame of the page component mounted from apps/web/render-preview against stubbed reads, not a photograph of the served route; the route shot for that row is still outstanding.',
    ],
    routes: rows,
  }
}

export function isLocalBaseUrl(value) {
  try {
    const url = new URL(value)
    return (
      ['http:', 'https:'].includes(url.protocol) &&
      ['localhost', '127.0.0.1', '[::1]', '::1'].includes(url.hostname)
    )
  } catch {
    return false
  }
}

export function isReadyResponse(response, requestedUrl) {
  if (!response || response.status !== 200 || response.redirected) return false
  try {
    return new URL(response.url || requestedUrl).origin === new URL(requestedUrl).origin
  } catch {
    return false
  }
}

export async function waitUp(
  base,
  {
    fetchImpl = fetch,
    now = Date.now,
    sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms)),
    timeoutMs = 180_000,
  } = {},
) {
  if (!isLocalBaseUrl(base))
    throw new Error(`UX shots require a localhost base URL; received ${base}`)
  const deadline = now() + timeoutMs
  while (now() < deadline) {
    try {
      const response = await fetchImpl(base, {
        signal: AbortSignal.timeout(2500),
        redirect: 'manual',
      })
      if (isReadyResponse(response, base)) return response
    } catch {
      // The server may still be compiling or starting.
    }
    if (now() + 300 > deadline) break
    await sleep(300)
  }
  throw new Error(`dev server never returned HTTP 200 at ${base}`)
}

function routeUrl(base, route) {
  const root = base.endsWith('/') ? base : `${base}/`
  return new URL(route, root).href
}

/** The URL a state shot requests: the route plus the state's query string. */
export function stateUrl(base, route, query) {
  const url = routeUrl(base, route)
  if (!query) return url
  return `${url}${url.includes('?') ? '&' : '?'}${query}`
}

/**
 * The seed for one state or fixture shot, as a single serializable addInitScript argument.
 * Stored settings are JSON (useStoredSetting runs JSON.parse), so the locale is written with
 * JSON.stringify: 'language.locale' = '"ar"', never 'ar'.
 */
export function seedArg(theme, { fixture, state } = {}) {
  const eInk = state?.theme === 'e-ink'
  const storage = { ...(fixture?.storage ?? {}), ...(state?.storage ?? {}) }
  if (eInk) storage['lh-theme'] = 'e-ink'
  if (state?.locale) storage['language.locale'] = JSON.stringify(state.locale)
  return {
    theme: eInk ? 'e-ink' : theme,
    storage,
    eInk,
    dir: state?.dir ?? (state?.locale === 'ar' ? 'rtl' : undefined),
    fetch: [...(fixture?.fetch ?? []), ...(state?.fetch ?? [])],
  }
}

/**
 * The init script for a state or fixture shot: seeds localStorage, paints the e-ink class the way
 * THEME_INIT_SCRIPT does, sets the document direction, and installs the fetch stub. Runs before any
 * page script, so the app boots inside the state instead of being edited into it afterwards.
 */
export function seedPage(arg) {
  try {
    localStorage.setItem('lh-theme', arg.theme)
    localStorage.setItem('lh-onboarding-dismissed', '1')
    for (const key of Object.keys(arg.storage || {})) localStorage.setItem(key, arg.storage[key])
    // documentElement is null this early on some navigations; captureRoute re-applies the class
    // and the direction after load, so a miss here costs nothing.
    const el = document.documentElement
    if (el && arg.eInk) {
      el.classList.add('theme-e-ink')
      el.style.colorScheme = 'light'
    }
    if (el && arg.dir) el.dir = arg.dir
    const rules = arg.fetch || []
    if (rules.length) {
      const real = window.fetch ? window.fetch.bind(window) : null
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : (input && input.url) || ''
        for (const rule of rules) {
          if (url.includes(rule.match)) {
            const text = JSON.stringify(rule.body).replace(/"@now([+-]\d+)"/g, (_, ms) =>
              JSON.stringify(new Date(Date.now() + Number(ms)).toISOString()),
            )
            return new Response(text, {
              status: rule.status || 200,
              headers: { 'content-type': 'application/json' },
            })
          }
        }
        return real ? real(input, init) : new Response('{}', { status: 404 })
      }
    }
  } catch {
    // A seed that fails must not blank the page; the shot is judged on what renders.
  }
}

async function scrollPage(page) {
  await page.evaluate(async () => {
    const step = Math.max(600, Math.round(window.innerHeight * 0.8))
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((resolveScroll) => setTimeout(resolveScroll, 180))
    }
    window.scrollTo(0, document.body.scrollHeight)
    await new Promise((resolveScroll) => setTimeout(resolveScroll, 250))
    window.scrollTo(0, 0)
    await new Promise((resolveScroll) => setTimeout(resolveScroll, 250))
  })
}

async function captureRoute(
  page,
  base,
  out,
  route,
  name,
  width,
  theme,
  count,
  { query = '', state = '', dir, eInk = false, path, pdf = false, scroll, forbid = [] } = {},
) {
  const response = await page.goto(stateUrl(base, path ?? route, query), {
    waitUntil: 'load',
    timeout: 60_000,
  })
  if (!response || response.status >= 400) {
    if (!(name === '404' && response?.status === 404))
      throw new Error(`${route || '/'} returned HTTP ${response?.status ?? 'no response'}`)
  }
  if (name === '404' && response.status !== 404)
    throw new Error('the deliberate missing route did not return HTTP 404')
  if (dir || eInk)
    await page.evaluate(
      ({ dir: direction, eInk: ink }) => {
        if (ink) {
          document.documentElement.classList.add('theme-e-ink')
          document.documentElement.style.colorScheme = 'light'
        }
        if (direction) document.documentElement.dir = direction
      },
      { dir, eInk },
    )
  await page.waitForTimeout(1800)
  const scrolled = typeof scroll === 'number'
  if (scrolled) {
    await page.evaluate(async (fraction) => {
      const max = Math.max(0, document.body.scrollHeight - window.innerHeight)
      window.scrollTo(0, Math.round(max * fraction))
      await new Promise((resolveScroll) => setTimeout(resolveScroll, 900))
    }, scroll)
  } else {
    await scrollPage(page)
  }
  await page.waitForTimeout(600)
  const file = `${out}/${shotName(name, width, theme, state)}.png`
  await page.screenshot({ path: file, fullPage: !scrolled })
  // The shot is kept as evidence, and a shot of a gate or an empty state is not a capture.
  const problem = pageProblem(await page.evaluate(() => document.body?.innerText ?? ''), forbid)
  if (problem) throw new Error(`${problem}, so this is not a render of ${route || '/'}`)
  if (pdf) {
    // The print layout, as paper sees it: print media, the sheet's own @page size.
    await page.emulateMedia({ media: 'print' })
    await page.pdf({
      path: `${out}/${shotName(name, width, theme, state)}.pdf`,
      printBackground: true,
      preferCSSPageSize: true,
    })
    await page.emulateMedia({ media: 'screen' })
  }
  console.log(`ok ${shotName(name, width, theme, state)} (#${count})`)
}

/** One state shot: its own context, because the media feature is a context option. */
/**
 * The init script for a plain shot, or undefined when the route has no fixture and can share the
 * page the sweep already has open.
 */
export function plainSeed(theme, name, fixtures = FIXTURES) {
  const fixture = fixtures[name]
  return fixture ? seedArg(theme, { fixture }) : undefined
}

/**
 * One plain shot. A route that declares a fixture is shot in a context of its own, because the stub
 * is an init script and has to be in place before the route's first request - the shared page has
 * already booted the previous route's app. Everything else keeps the shared page, which is what
 * makes the sweep cheap.
 */
async function capturePlainShot({
  browser,
  page,
  base,
  out,
  route,
  name,
  width,
  theme,
  count,
  fixture,
  storageState,
  seeded,
}) {
  const options = {
    query: seededQuery(name, seeded) || fixture?.query || '',
    forbid: seeded ? (ROUTE_FORBID[name] ?? []) : [],
  }
  if (!fixture) {
    await captureRoute(page, base, out, route, name, width, theme, count, options)
    return
  }
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    ...(storageState ? { storageState } : {}),
  })
  try {
    await context.addInitScript(seedPage, seedArg(theme, { fixture }))
    const shotPage = await context.newPage()
    await captureRoute(shotPage, base, out, route, name, width, theme, count, options)
  } finally {
    await context.close()
  }
}

async function captureStateShot(
  browser,
  { base, out, route, name, width, theme, state, fixture, count, storageState, seeded },
) {
  const effectiveTheme = state.theme ?? theme
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    ...(storageState ? { storageState } : {}),
    ...(state.media === 'reduce' ? { reducedMotion: 'reduce' } : {}),
  })
  try {
    const seed = seedArg(theme, { fixture, state })
    await context.addInitScript(seedPage, seed)
    const page = await context.newPage()
    await captureRoute(page, base, out, route, name, width, effectiveTheme, count, {
      query: state.query ?? seededQuery(name, seeded),
      state: state.state,
      dir: seed.dir,
      eInk: seed.eInk,
      path: state.path,
      pdf: state.pdf === true,
      scroll: state.scroll,
      forbid: [...(state.forbid ?? []), ...(seeded ? (ROUTE_FORBID[name] ?? []) : [])],
    })
  } finally {
    await context.close()
  }
}

export async function captureUxShots({
  base = DEFAULT_BASE,
  out = DEFAULT_OUT,
  chromiumImpl,
  routes = discoverRoutes(),
  widths = WIDTHS,
  themes = THEMES,
  statesTable = STATES,
  fixtures = FIXTURES,
  waitForServer = waitUp,
  validateRoutes = true,
  appRoot = APP_ROOT,
  storageState,
  seeded,
} = {}) {
  const routeErrors = validateRoutes ? routeInventoryErrors(routes, appRoot) : []
  // The tables are checked against the full inventory, not the selected subset: --only settings
  // must not fail because STATES also describes practice.
  const stateErrors = validateRoutes
    ? stateInventoryErrors(discoverRoutes(appRoot), statesTable, fixtures)
    : []
  const inventoryErrors = [...routeErrors, ...stateErrors]
  if (inventoryErrors.length)
    throw new Error(`UX shots route inventory is stale: ${inventoryErrors.join('; ')}`)
  if (!isAbsolute(out)) throw new Error(`output directory must be absolute: ${out}`)
  await waitForServer(base)
  await mkdir(out, { recursive: true })
  const launcher = chromiumImpl ?? (await import('@playwright/test')).chromium
  // The repo's render convention: a system Chrome pointed at by BROWSER_RENDER_CHROME, so a box
  // without a Playwright browser download can still shoot.
  const executablePath = process.env.BROWSER_RENDER_CHROME || undefined
  const browser = await launcher.launch({
    ...(executablePath ? { executablePath } : {}),
    args: ['--no-sandbox'],
  })
  const results = {}
  const resultsStates = {}
  // Why a route failed, kept per route. A run that says only "failed" throws away the one thing the
  // next person needs, and a row that records the error is a row nobody has to reproduce the run to
  // understand.
  const errors = {}
  let count = 0
  console.log(summaryLine(routes, widths, themes, statesTable))
  try {
    for (const theme of themes) {
      for (const width of widths) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          ...(storageState ? { storageState } : {}),
        })
        try {
          await context.addInitScript((value) => {
            localStorage.setItem('lh-theme', value)
            localStorage.setItem('lh-onboarding-dismissed', '1')
          }, theme)
          let page = await context.newPage()
          for (const [route, name] of routes) {
            count++
            try {
              await capturePlainShot({
                browser,
                page,
                base,
                out,
                route,
                name,
                width,
                theme,
                count,
                fixture: fixtures[name],
                storageState,
                seeded,
              })
              if (results[name] !== 'failed') results[name] = 'captured'
            } catch (error) {
              // A per-row outcome stays per-row. The route that threw fails its own row, with its
              // own error, and the shared page is replaced so the next route starts from a clean
              // context instead of inheriting a poisoned one.
              results[name] = 'failed'
              errors[name] = error?.message ?? String(error)
              console.error(`FAIL ${shotName(name, width, theme)}: ${errors[name]}`)
              try {
                await page.close()
              } catch {
                // A page that is already gone, or a stand-in with no close: either way the next
                // route still gets a fresh one below.
              }
              page = await context.newPage()
            }
          }
        } finally {
          await context.close()
        }
      }
    }
    // State shots run after the plain sweep, each in the context its media feature needs. A state
    // with a theme override (e-ink) shoots once per width, in the first theme's pass.
    for (const theme of themes) {
      for (const width of widths) {
        for (const [route, name] of routes) {
          for (const state of statesTable[name] ?? []) {
            if (state.theme && theme !== themes[0]) continue
            count++
            try {
              await captureStateShot(browser, {
                base,
                out,
                route,
                name,
                width,
                theme,
                state,
                fixture: fixtures[name],
                count,
                storageState,
                seeded,
              })
              if (!resultsStates[name]) resultsStates[name] = []
              if (!resultsStates[name].includes(state.state)) resultsStates[name].push(state.state)
            } catch (error) {
              results[name] = 'failed'
              errors[name] = error?.message ?? String(error)
              console.error(
                `FAIL ${shotName(name, width, state.theme ?? theme, state.state)}: ${errors[name]}`,
              )
            }
          }
        }
      }
    }
    console.log(`DONE ${count} shots → ${out}`)
    return { count, results, resultsStates, errors }
  } finally {
    await browser.close()
  }
}

function flag(argv, name) {
  const i = argv.indexOf(name)
  if (i < 0) return undefined
  const [value] = argv.splice(i, 2).slice(1)
  return value
}

/**
 * Usage: node scripts/ux-shots.mjs [BASE_URL] [OUT_DIR] [--only a,b] [--limit N] [--manifest PATH]
 *          [--storage-state PATH] [--seeded IDS_JSON] [--strict]
 *        --seeded reads the ids file seed-harness-data.ts wrote, shoots the ?id= routes with those
 *        ids, and fails any shot of a route that says it has nothing (ROUTE_FORBID).
 *        --storage-state loads a Playwright session (a paired owner) into every browser context.
 *        --strict exits 1 when any shot failed, including a shot of a gate or an empty state.
 *        node scripts/ux-shots.mjs --list      prints "N routes, M shots" and exits
 *        node scripts/ux-shots.mjs --write-manifest   rewrites docs/render-shots.json, no browser
 */
export async function runCli(argv = process.argv.slice(2)) {
  const args = [...argv]
  const only = flag(args, '--only')?.split(',').filter(Boolean)
  const limit = Number(flag(args, '--limit')) || undefined
  const manifestPath = flag(args, '--manifest') ?? MANIFEST_PATH
  const storageState = flag(args, '--storage-state')
  const strict = args.includes('--strict')
  const seededPath = flag(args, '--seeded')
  const list = args.includes('--list')
  const writeOnly = args.includes('--write-manifest')
  const positional = args.filter((a) => !a.startsWith('--'))
  const base = positional[0] ?? DEFAULT_BASE
  const out = positional[1] ?? DEFAULT_OUT
  try {
    const seeded = seededPath ? parseSeeded(await readFile(seededPath, 'utf8')) : undefined
    const all = discoverRoutes()
    const routes = selectRoutes(all, { only, limit })
    console.log(summaryLine(routes))
    if (list) return null
    const previous = await readFile(manifestPath, 'utf8').then(JSON.parse, () => undefined)
    const commit = gitOut(['rev-parse', 'HEAD'], dirname(APP_ROOT))
    const save = async (results, resultsStates = {}, errors = {}) => {
      // A subset run only updates the rows it touched; the rest keep their last verdict, their
      // states, their reason and the sha of the page that verdict describes.
      const full = buildManifest(all, { previous, results, resultsStates, errors, commit })
      await writeFile(manifestPath, `${stringifyManifest(full)}\n`)
    }
    if (writeOnly) {
      await save({})
      return null
    }
    const { count, results, resultsStates, errors } = await captureUxShots({
      base,
      out,
      routes,
      storageState,
      seeded,
    })
    await save(results, resultsStates, errors)
    const failed = Object.entries(results).filter(([, verdict]) => verdict === 'failed')
    if (strict && failed.length) {
      console.error(
        `STRICT: ${failed.length} route(s) failed: ${failed.map(([n]) => n).join(', ')}`,
      )
      process.exitCode = 1
    }
    return count
  } catch (error) {
    console.error(error)
    process.exitCode = 1
    return null
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await runCli()
