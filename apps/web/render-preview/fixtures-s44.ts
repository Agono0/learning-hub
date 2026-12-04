import { dayGoalProgress, weekGoalProgress } from '@learning-hub/core/focus-goal'
/** Fixtures for the S4-S44 harness. Illustrative data only; every shape follows the route's own types. */
const NOW = Date.UTC(2026, 11, 4, 9, 0, 0)
const pad = (n: number) => String(n).padStart(2, '0')
const day = (offset: number) => {
  const d = new Date(NOW + offset * 86400000)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

// ---- databases -------------------------------------------------------------------------------
const opt = (id: string, label: string, color: string) => ({ id, label, color })
const props = [
  { id: 'p-title', name: 'Name', type: 'title', config: {}, position: 'a0', deletedAt: null },
  {
    id: 'p-status',
    name: 'Status',
    type: 'select',
    config: {
      options: [
        opt('o-todo', 'To read', 'gray'),
        opt('o-doing', 'Reading', 'blue'),
        opt('o-done', 'Done', 'green'),
      ],
    },
    position: 'a1',
    deletedAt: null,
  },
  { id: 'p-due', name: 'Due', type: 'date', config: {}, position: 'a2', deletedAt: null },
  {
    id: 'p-pages',
    name: 'Pages',
    type: 'number',
    config: { format: 'plain' },
    position: 'a3',
    deletedAt: null,
  },
  {
    id: 'p-tags',
    name: 'Topics',
    type: 'multi_select',
    config: {
      options: [
        opt('t-mem', 'Memory', 'purple'),
        opt('t-lang', 'Language', 'orange'),
        opt('t-math', 'Math', 'red'),
      ],
    },
    position: 'a4',
    deletedAt: null,
  },
  { id: 'p-read', name: 'Finished', type: 'checkbox', config: {}, position: 'a5', deletedAt: null },
  { id: 'p-link', name: 'Source', type: 'url', config: {}, position: 'a6', deletedAt: null },
] as const
const rowsData = [
  ['Make It Stick', 'o-done', -12, 313, ['t-mem'], true, 'https://example.org/make-it-stick'],
  [
    'Ultralearning',
    'o-doing',
    3,
    304,
    ['t-mem', 't-lang'],
    false,
    'https://example.org/ultralearning',
  ],
  ['A Mind for Numbers', 'o-todo', 10, 336, ['t-math'], false, ''],
  ['Fluent Forever', 'o-doing', 6, 352, ['t-lang'], false, 'https://example.org/fluent-forever'],
  ['How We Learn', 'o-todo', 21, 288, ['t-mem'], false, ''],
  ['The Art of Learning', 'o-done', -30, 288, [], true, 'https://example.org/art-of-learning'],
] as const
const rows = rowsData.map((r, i) => ({
  id: `r${i + 1}`,
  pageId: `pg${i + 1}`,
  title: r[0],
  values: {
    'p-status': r[1],
    'p-due': { start: day(r[2]), hasTime: false },
    'p-pages': r[3],
    'p-tags': [...r[4]],
    'p-read': r[5],
    'p-link': r[6] || null,
  },
  position: `n${i}`,
  createdAt: NOW - i * 86400000,
  updatedAt: NOW - i * 3600000,
  deletedAt: null,
}))
const baseCfg = {
  version: 1,
  visiblePropertyIds: props.map((p) => p.id),
  filter: { op: 'and', items: [] },
  sorts: [],
  groupBy: null,
  showNewProperties: true,
}
const views = [
  { id: 'v-table', name: 'All books', layout: 'table', position: 'a0', config: baseCfg },
  {
    id: 'v-board',
    name: 'By status',
    layout: 'board',
    position: 'a1',
    config: { ...baseCfg, groupBy: 'p-status' },
  },
  { id: 'v-list', name: 'List', layout: 'list', position: 'a2', config: baseCfg },
]
const database = {
  id: 'db1',
  workspaceId: 'w1',
  pageId: 'pgdb',
  title: 'Reading list',
  defaultViewId: 'v-table',
  properties: props,
  rows,
  views,
}

// ---- journal ---------------------------------------------------------------------------------
const entries = [
  [
    0,
    4,
    'Finished the cell-biology deck. Explained spacing to a friend.',
    'My quiet desk and morning light.',
    'Worried the exam covers chapter 9.',
  ],
  [
    -1,
    3,
    'Held a 25 minute focus block without my phone.',
    'Mum called to ask how revision is going.',
    '',
  ],
  [-2, 5, 'Cleared 40 reviews before breakfast.', 'A friend shared their notes.', ''],
  [-4, 2, 'Only a few reviews, but I showed up.', 'Tea.', 'Behind on the maths problem set.'],
  [-5, 3, 'Re-wrote the weak cards in my own words.', '', ''],
  [-9, 4, 'Started the language immersion block.', 'Sunshine on the walk home.', ''],
].map((e, i) => ({
  id: i + 1,
  date: day(e[0] as number),
  mood: e[1] as number,
  smallWins: e[2] as string,
  gratitude: e[3] as string,
  worryDump: e[4] as string,
  aiInsight: null,
}))
const weekly = {
  weekStart: day(-4),
  weekEnd: day(2),
  days: [-4, -3, -2, -1, 0, 1, 2].map((o, i) => ({
    date: day(o),
    reviews: [18, 0, 40, 22, 31, 0, 0][i],
    xp: 50,
    focusMinutes: [25, 0, 50, 25, 45, 0, 0][i],
    habitsDone: 2,
    mood: [3, null, 5, 3, 4, null, null][i],
  })),
  totals: { reviews: 111, xp: 380, focusMinutes: 145, habitsDone: 11 },
  moodAvg: 3.8,
  prompts: [
    'What did you learn this week that you could teach someone else?',
    'Which review sessions felt hardest, and what made them hard?',
    'What is one thing you will do differently next week?',
  ],
}
const startOf = (offset: number, h: number, m: number) => {
  const d = new Date(NOW + offset * 86400000)
  d.setUTCHours(h, m, 0, 0)
  return d.toISOString()
}
const sessions = [
  [0, 8, 30, 25, 1480, 1, 'Cell biology deck', 4],
  [0, 18, 0, 50, 2900, 2, 'Maths problem set', 3],
  [-1, 9, 0, 25, 1500, 0, null, 5],
  [-2, 20, 15, 25, 1190, 1, 'Spanish immersion', 2],
  [-3, 7, 45, 90, 5300, 3, 'Thesis outline', null],
].map((s, i) => ({
  id: `s${i + 1}`,
  startedAt: startOf(s[0] as number, s[1] as number, s[2] as number),
  endedAt: startOf(s[0] as number, s[1] as number, (s[2] as number) + (s[3] as number)),
  localDate: day(s[0] as number),
  plannedMinutes: s[3],
  focusedSeconds: s[4],
  breaks: s[5],
  taskId: null,
  taskLabel: s[6],
  rating: s[7],
  correctedAt: null,
}))

// ---- habits ----------------------------------------------------------------------------------
const logs = (n: number, skip: number[] = []) =>
  Array.from({ length: n }, (_, i) => day(-i)).filter((_, i) => !skip.includes(i))
const habits = [
  [
    'Morning review block',
    'After coffee',
    'time',
    'Want to feel on top of the day',
    'Open the app and clear due cards',
    'Streak flame and a clear queue',
    'Make coffee',
    70,
    [],
    'automatic',
  ],
  [
    'Read 10 pages',
    'Sit on the sofa',
    'location',
    'Curiosity about the next chapter',
    'Read ten pages of the current book',
    'A tick on the tracker',
    null,
    24,
    [2, 9],
    'solidifying',
  ],
  [
    'Evening journal',
    'Brush teeth',
    'action',
    null,
    'Write one small win',
    null,
    'Brush teeth',
    5,
    [1],
    'forming',
  ],
].map((h, i) => {
  const days = h[7] as number
  return {
    id: i + 1,
    name: h[0],
    cue: h[1],
    cueType: h[2],
    craving: h[3],
    response: h[4],
    reward: h[5],
    anchor: h[6],
    order: i,
    archived: false,
    logDates: logs(Math.min(days, 30), h[8] as number[]),
    todayDone: i === 0,
    solidifying: {
      days,
      stage: h[9],
      daysToNext: h[9] === 'automatic' ? 0 : h[9] === 'solidifying' ? 46 : 16,
      nextStage: h[9] === 'automatic' ? null : h[9] === 'solidifying' ? 'automatic' : 'solidifying',
    },
  }
})

// ---- ideas / quotes --------------------------------------------------------------------------
const idea = (
  id: number,
  title: string,
  content: string,
  stage: string,
  tags: string[],
  decay: number,
  projectId: number | null = null,
) => ({
  id,
  title,
  content,
  stage,
  tags,
  resurfaceEveryDays: 14,
  lastResurfacedAt: day(-10),
  decayScore: decay,
  projectId,
  createdAt: day(-20 - id),
})
const ideas = [
  idea(
    1,
    'Teach-back sessions for every deck',
    'Record a 2 minute explanation after each deck and re-listen a week later.',
    'seed',
    ['learning', 'audio'],
    0.2,
  ),
  idea(
    2,
    'Interleave maths with language reviews',
    'Mix topics on purpose to build discrimination.',
    'seed',
    ['learning'],
    0.6,
  ),
  idea(
    3,
    'Weekly retrieval quiz from journal wins',
    'Turn small wins into questions on Sunday.',
    'growing',
    ['journal'],
    0.35,
  ),
  idea(
    4,
    'Shared deck leagues',
    'Friendly weekly leagues with handles, not names.',
    'validated',
    ['community'],
    0.1,
  ),
  idea(
    5,
    'Study sprint planner',
    'Plan sprints against the exam date.',
    'project',
    ['planning'],
    0.05,
    1,
  ),
]
const quotes = [
  [
    1,
    'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
    'Will Durant',
    'Summing up Aristotle, in The Story of Philosophy.',
    ['habits'],
    true,
    false,
    'en',
  ],
  [2, 'العلم في الصغر كالنقش على الحجر', 'حكمة عربية', null, ['learning'], false, false, 'ar'],
  [
    3,
    'It does not matter how slowly you go as long as you do not stop.',
    'Confucius',
    null,
    ['persistence'],
    false,
    false,
    'en',
  ],
  [
    4,
    'Tell me and I forget. Teach me and I remember. Involve me and I learn.',
    'Attributed to Benjamin Franklin',
    'Often misattributed to Xunzi.',
    ['learning', 'teaching'],
    false,
    true,
    'en',
  ],
].map((q) => ({
  id: q[0],
  text: q[1],
  author: q[2],
  context: q[3],
  tags: q[4],
  favorite: q[5],
  isUserAdded: q[0] === 4,
  hidden: q[6],
  language: q[7],
}))

// ---- retention planner -----------------------------------------------------------------------
const grid = [0.8, 0.85, 0.9, 0.93, 0.95, 0.97].map((r, i) => ({
  retention: r,
  reviews: 4200 + i * 900,
  meanDailyReviews: [48, 58, 74, 92, 118, 171][i],
  meanDailyMinutes: [14.5, 17.6, 22.4, 28.9, 36.2, 52.7][i],
  peakDailyMinutes: [31, 36, 44, 52, 66, 94][i],
  lapseShare: 0.2 - i * 0.03,
  fitsBudget: i < 4,
}))
const planner = {
  ok: true,
  cardsTruncated: false,
  result: {
    status: 'ok',
    message: 'Simulated 1,500 of 2,310 eligible cards over 90 days.',
    asOf: new Date(NOW).toISOString(),
    currentRetention: 0.9,
    currentSource: 'global',
    weights: 'default',
    horizonDays: 90,
    budgetMinutes: 30,
    seed: 20260101,
    scope: 'all-decks',
    fingerprint: 'fp-4f2a91',
    coverage: {
      total: 2860,
      eligible: 2310,
      simulated: 1500,
      scaleUp: 1.54,
      excludedNew: 310,
      excludedLearning: 120,
      excludedRelearning: 40,
      excludedSuspended: 80,
      excludedOwnSettings: 0,
      selection: 'every-kth-by-id',
      stride: 2,
    },
    timing: {
      source: 'per-rating-median',
      secondsByRating: [14, 9, 6, 4],
      secondsOverall: 7,
      usable: 1800,
      considered: 2000,
      coverage: 0.9,
      note: 'Medians from your last 2,000 timed reviews.',
    },
    passMix: { hard: 0.12, good: 0.72, easy: 0.16, n: 5400, source: 'history' },
    grid,
    schedulerCalls: 210000,
    maxCalls: 400000,
    recommendation: {
      retention: 0.93,
      basis: 'It is the highest tested value whose mean daily time stays at or under your budget.',
    },
    calibration: {
      heldOutReviews: 800,
      scored: 790,
      activeLogLoss: 0.31,
      activeRmse: 0.07,
      defaultLogLoss: 0.33,
      defaultRmse: 0.08,
      usingCustomWeights: false,
      note: 'Default weights predict held-out reviews about as well as custom ones would.',
    },
  },
}

const json = (v: unknown) => v
export function answer(url: URL, method: string, body?: any): unknown {
  const p = url.pathname
  if (method !== 'GET') {
    if (p === '/api/retention-planner') return planner
    if (p.endsWith('/query')) return queryResult(body?.viewId)
    return json({ ok: true })
  }
  if (p === '/api/workspaces') return { workspaces: [{ id: 'w1', name: 'Personal' }] }
  if (p === '/api/databases')
    return { databases: [{ id: 'db1', title: 'Reading list', pageId: 'pgdb' }] }
  if (p === '/api/databases/db1') return { database }
  if (p === '/api/ai/transport') return { configured: false, providers: [] }
  if (p === '/api/settings') return { settings: { desiredRetention: 0.9 } }
  if (p === '/api/journal') return { entries }
  if (p === '/api/journal/weekly') return weekly
  if (p === '/api/journal/reflections')
    return {
      weekStart: weekly.weekStart,
      prompts: weekly.prompts,
      reflections: [
        {
          id: 1,
          weekStart: weekly.weekStart,
          promptIndex: 0,
          promptText: weekly.prompts[0],
          answer: 'Spacing beats cramming, and I can explain why in two sentences.',
          updatedAt: day(0),
        },
      ],
    }
  if (p === '/api/sessions') return { sessions }
  if (p === '/api/habits')
    return { habits, today: day(0), stageThresholds: { solidifying: 21, automatic: 66 } }
  if (p === '/api/tasks-counters')
    return {
      counters: [
        { id: 1, label: 'Glasses of water', color: 'teal', archived: false },
        { id: 2, label: 'Pages read', color: 'indigo', archived: false },
      ],
    }
  if (p.startsWith('/api/tasks-counters/'))
    return {
      counter: { id: 1, label: 'Glasses of water', color: 'teal', archived: false },
      logs: [
        { day: day(0), count: 3 },
        { day: day(-1), count: 5 },
        { day: day(-2), count: 4 },
      ],
    }
  if (/^\/api\/habits\/\d+\/insights$/.test(p)) return habitInsights()
  if (/^\/api\/habits\/\d+\/plan$/.test(p)) return { plan: null }
  if (p === '/api/habits/session-time') return { totals: [{ habitId: 1, seconds: 5400 }] }
  if (p === '/api/focus/goal') return focusGoal(url)
  if (p === '/api/ideas')
    return {
      ideas,
      links: [{ id: 1, fromIdeaId: 1, toIdeaId: 3, type: 'supports', context: null }],
      total: ideas.length,
      hasMore: false,
    }
  if (p === '/api/ideas/projects')
    return {
      projects: [
        {
          project: {
            id: 1,
            title: 'Study sprint planner',
            description: 'Plan sprints against the exam date.',
            status: 'active',
          },
          idea: { id: 5, title: 'Study sprint planner' },
        },
      ],
    }
  if (p === '/api/quotes')
    return url.searchParams.get('mode') === 'daily'
      ? { quote: quotes[0], date: day(0) }
      : { quotes }
  return undefined
}
function queryResult(viewId?: string) {
  const groups =
    viewId === 'v-board'
      ? ['o-todo', 'o-doing', 'o-done'].map((k) => ({
          key: k,
          label: ([...(props[1].config.options as readonly any[])] as any[]).find((o) => o.id === k)
            .label,
          rowIds: rows.filter((r) => r.values['p-status'] === k).map((r) => r.id),
        }))
      : []
  return { rows, groups, total: rows.length, nextOffset: null }
}

function habitInsights() {
  const win = (windowDays: number, completed: number) => ({
    windowDays,
    completed,
    repaired: 1,
    skipped: 1,
    pausedDays: 0,
    percent: Math.round((completed / windowDays) * 100),
    notEnoughData: false,
  })
  return {
    today: day(0),
    stats: {
      windows: [win(7, 6), win(30, 24), win(90, 70)],
      trend: { difference: 8, direction: 'up', withinNoise: false },
      currentStreak: 12,
      longestStreak: 31,
    },
    days: Array.from({ length: 28 }, (_, i) => ({
      date: day(-27 + i),
      state: i % 9 === 4 ? 'skipped' : i % 11 === 6 ? null : 'done',
      paused: false,
    })),
    canSkip: true,
    repair: { available: true, days: [day(-9)] },
  }
}

function focusGoal(url: URL) {
  const settings = {
    dailyMinutes: Number(url.searchParams.get('dailyMinutes') ?? 90),
    blockMinutes: Number(url.searchParams.get('blockMinutes') ?? 25),
    restDays: (url.searchParams.get('restDays') ?? '').split(',').filter(Boolean).map(Number),
  }
  const met = new URLSearchParams(location.search).get('state') === 'met'
  const records = [
    [0, met ? 6300 : 2700],
    [-1, 5400],
    [-2, 3000],
    [-3, 6000],
    [-4, 1200],
  ].map(([o, s]) => ({ localDate: day(o), focusedSeconds: s }))
  const todayKey = day(0)
  return {
    todayKey,
    settings,
    today: dayGoalProgress({ records, todayKey, settings }),
    week: weekGoalProgress({ records, todayKey, settings, firstDayOfWeek: 1 }),
  }
}
