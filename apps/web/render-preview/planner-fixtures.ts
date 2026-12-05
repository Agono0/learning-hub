/**
 * The planner harness's data: one learner's week, the same numbers for every shot.
 *
 * The page and every card on it read from `/api/*`, so the harness answers those paths with this
 * module instead of letting a card fall into its error state. The numbers are one consistent story
 * (a Statistics exam in twelve days, three courses, three blocks today, one of them started) rather
 * than placeholder text, because the point of the shots is what the page does with real content.
 *
 * Nothing here invents a measured figure the app itself would not have: workload, the study-day
 * ledger, the month and the history are all rows the server computes from the same plan.
 */

export interface PlannerFixtures {
  today: string
  /** The response for one `/api/*` path (query string ignored), or null to fall through to fetch. */
  answer(path: string): unknown | null
}

function dayKey(offsetDays: number): string {
  const at = new Date()
  at.setDate(at.getDate() + offsetDays)
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(
    at.getDate(),
  ).padStart(2, '0')}`
}

export function plannerFixtures(): PlannerFixtures {
  const today = dayKey(0)
  const yesterday = dayKey(-1)
  const month = today.slice(0, 7)
  const weekStart = dayKey(-3)
  const weekEnd = dayKey(3)

  const courses = [
    {
      courseId: 1,
      title: 'Statistics',
      estHours: 42,
      progressFraction: 0.62,
      examDate: dayKey(12),
    },
    {
      courseId: 2,
      title: 'Linear algebra',
      estHours: 28,
      progressFraction: 0.71,
      examDate: null,
    },
    {
      courseId: 3,
      title: 'Organic chemistry',
      estHours: 55,
      progressFraction: 0.34,
      examDate: dayKey(26),
    },
  ]

  const plan = {
    weeks: 8,
    weeklyMinutes: 1080,
    restDay: 5,
    blocks: [
      { day: 0, minutes: 180, courseId: 1, label: 'Statistics' },
      { day: 1, minutes: 180, courseId: 2, label: 'Linear algebra' },
      { day: 2, minutes: 180, courseId: 1, label: 'Statistics' },
      { day: 3, minutes: 180, courseId: 3, label: 'Organic chemistry' },
      { day: 4, minutes: 180, courseId: 1, label: 'Statistics' },
      { day: 5, minutes: 0, courseId: null, label: 'Rest' },
      { day: 6, minutes: 180, courseId: 3, label: 'Organic chemistry' },
    ],
  }

  const blocksToday = [
    {
      id: 41,
      date: today,
      startMinute: 540,
      endMinute: 600,
      minutes: 60,
      courseId: 1,
      label: 'Statistics — problem set 4',
      status: 'in-progress',
      partialSeconds: 1200,
      actualSeconds: null,
    },
    {
      id: 42,
      date: today,
      startMinute: 660,
      endMinute: 720,
      minutes: 60,
      courseId: 2,
      label: 'Linear algebra — eigenvalues',
      status: null,
      partialSeconds: null,
      actualSeconds: null,
    },
    {
      id: 43,
      date: today,
      startMinute: 1020,
      endMinute: 1080,
      minutes: 60,
      courseId: 3,
      label: 'Organic chemistry — mechanisms',
      status: null,
      partialSeconds: null,
      actualSeconds: null,
    },
  ]

  const pace = {
    courseId: 1,
    examTitle: 'Statistics final',
    examDate: dayKey(12),
    state: 'behind',
    remainingMinutes: 620,
    remainingLessons: 11,
    estimatedLessons: 2,
    medianMinutes: 30,
    studyDaysLeft: 10,
    minutesPerDay: 62,
    capacityPerDay: 45,
    deficitPerDay: 17,
    overPercent: 38,
    change: -4,
  }

  const ledger = {
    zone: 'Africa/Cairo',
    dayStartHour: 4,
    today,
    trackingSince: dayKey(-24),
    snapshots: [
      { dayKey: yesterday, plannedMinutes: 180, doneMinutes: 120, reviewsDone: 42 },
      { dayKey: today, plannedMinutes: 180, doneMinutes: 20, reviewsDone: 6 },
    ],
    records: [],
  }

  const workload = {
    day: {
      date: today,
      plannedMinutes: 180,
      actualMinutes: 20,
      availableMinutes: 180,
      overByMinutes: 0,
      overcommitted: false,
      unestimatedTasks: 2,
      blockCount: 3,
    },
  }

  const monthView = {
    month,
    days: 31,
    plannedMinutes: 4320,
    doneMinutes: 2810,
    sessions: 34,
    weeks: [
      {
        from: dayKey(-20),
        to: dayKey(-14),
        partial: false,
        days: 7,
        plannedMinutes: 1080,
        doneMinutes: 940,
        sessions: 11,
      },
      {
        from: dayKey(-13),
        to: dayKey(-7),
        partial: false,
        days: 7,
        plannedMinutes: 1080,
        doneMinutes: 610,
        sessions: 8,
      },
      {
        from: dayKey(-6),
        to: today,
        partial: true,
        days: 7,
        plannedMinutes: 1080,
        doneMinutes: 380,
        sessions: 6,
      },
    ],
  }

  const history = {
    entries: [
      { seq: 12, day: yesterday, kind: 'rebalance-accepted', counts: { items: 4, days: 3 } },
      { seq: 11, day: dayKey(-4), kind: 'rebalance-accepted', counts: { items: 2, days: 2 } },
    ],
    nextBeforeSeq: null,
  }

  const weekSuggestions = {
    weekStart,
    weekEnd,
    suggestions: [
      {
        rule: 'capacity' as const,
        figure: { days: 3, overByMinutes: 180 },
        action: 'open-planner' as const,
      },
    ],
  }

  const reminders = {
    options: [
      { minutes: 5, fireAt: 535, ok: true, refusal: null },
      { minutes: 10, fireAt: 530, ok: true, refusal: null },
      { minutes: 30, fireAt: 510, ok: true, refusal: null },
      { minutes: 60, fireAt: 480, ok: false, refusal: 'past' },
    ],
  }

  const tasksPlanner = {
    start: today,
    days: Array.from({ length: 7 }, (_, index) => ({
      day: dayKey(index),
      estimatedMs: index < 3 ? (index + 1) * 1_800_000 : 0,
      trackedMs: index === 0 ? 1_200_000 : 0,
      tasks:
        index === 0
          ? [
              {
                id: 7,
                title: 'Finish the statistics problem set',
                estimateMs: 1_800_000,
                priority: 'high',
                projectId: 2,
                due: today,
              },
              {
                id: 8,
                title: 'Summarise chapter 4',
                estimateMs: 900_000,
                priority: 'normal',
                projectId: 2,
                due: today,
              },
            ]
          : index === 1
            ? [
                {
                  id: 9,
                  title: 'Draft the lab report',
                  estimateMs: 1_800_000,
                  priority: 'normal',
                  projectId: 3,
                  due: dayKey(1),
                },
              ]
            : [],
    })),
    overdue: [
      { id: 12, title: 'Read the eigenvector notes', due: dayKey(-2), estimateMs: 1_200_000 },
    ],
  }

  const topTasks = {
    tasks: [
      { id: 21, title: 'Practice exam: statistics', due: null, estimateMs: 3_600_000 },
      { id: 22, title: 'Flashcards: named reactions', due: null, estimateMs: 1_800_000 },
    ],
  }

  const studyPlan = {
    savedPlan: plan,
    courses,
    paces: [pace],
    todayTarget: {
      state: 'plan' as const,
      lessonMinutes: 120,
      reviewMinutes: 60,
      totalMinutes: 180,
      capacityMinutes: 180,
      reason: null,
    },
    savedWeeklyMinutes: 1080,
    savedRestDay: 5,
    exams: [
      { id: 1, title: 'Statistics final', date: dayKey(12) },
      { id: 3, title: 'Organic chemistry final', date: dayKey(26) },
    ],
  }

  const rebalancePreview = {
    preview: { diff: [], moves: [], shortfallItems: 0, dayLimit: 3, unchanged: true },
    fingerprint: 'harness',
  }

  const answers: Array<[string, unknown]> = [
    ['/api/study-days', ledger],
    ['/api/planner/blocks', { blocks: blocksToday, unassigned: [{ date: today, seconds: 900 }] }],
    [
      '/api/planner/busy',
      {
        periods: [
          {
            calendarId: 'uni',
            startMinute: 600,
            endMinute: 660,
            title: 'Lecture: probability',
            allDay: false,
            date: today,
          },
        ],
      },
    ],
    ['/api/study-plan', studyPlan],
    ['/api/reminders/log', { ok: true, engagement: { sent: 18, clicked: 11, engagementPct: 61 } }],
    ['/api/planner/workload', workload],
    ['/api/planner/month', monthView],
    ['/api/planner/history', history],
    ['/api/planner/week-suggestions', weekSuggestions],
    ['/api/planner/reminders', reminders],
    ['/api/planner/rebalance', rebalancePreview],
    [
      '/api/planner/reschedule',
      { applied: true, skippedReason: null, moved: [], unscheduled: [], undo: null },
    ],
    ['/api/planner/deadlines', { deadlines: [], bindingId: null }],
    ['/api/sessions', { sessions: [] }],
    ['/api/tasks-planner', tasksPlanner],
    ['/api/tasks', topTasks],
    ['/api/calendar-feed-tokens', { ok: true, feeds: [] }],
    ['/api/planner/day-store', { entries: [] }],
    ['/api/calendar/import', { events: [], todos: [], counts: { events: 0, todos: 0 } }],
  ]

  return {
    today,
    answer(path: string) {
      // Longest prefix first: `/api/planner/blocks` must not be answered by `/api/planner`.
      const hit = answers.find(([prefix]) => path === prefix || path.startsWith(`${prefix}?`))
      return hit ? hit[1] : null
    },
  }
}

/** The same data, reachable by the direction prototypes for props the page would pass down. */
export function plannerFixtureData() {
  const f = plannerFixtures()
  return {
    today: f.today,
    plan: f.answer('/api/study-plan'),
    blocks: f.answer('/api/planner/blocks'),
    busy: f.answer('/api/planner/busy'),
    ledger: f.answer('/api/study-days'),
    workload: f.answer('/api/planner/workload'),
  }
}
