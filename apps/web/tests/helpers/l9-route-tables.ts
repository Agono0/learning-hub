/**
 * The social and curriculum route surfaces, with a body each route accepts far enough to reach its
 * identity check. Shared by the identity matrix (`l9-route-identity-matrix.test.ts`) and the claim
 * matrix (`l9-route-claims.test.ts`), so a route added to one is a route the other covers.
 *
 * Each entry names the path as a reader would say it, how to load the handler module, and a body or
 * query that gets past schema validation. Nothing here touches a database.
 */
export interface RouteModule {
  GET?: (req: Request) => Promise<Response>
  POST?: (req: Request) => Promise<Response>
  /** Handlers also export helpers (a nudge builder, a schema); they are not routes. */
  [name: string]: unknown
}

/** A body each route accepts far enough to reach its identity check. */
export const POSTS: [string, () => Promise<RouteModule>, unknown][] = [
  [
    'social/tutors',
    () => import('../../src/server/handlers/social/tutors/route'),
    { action: 'find', alias: 'ann', courseId: 'Math' },
  ],
  [
    'social/tutor-requests',
    () => import('../../src/server/handlers/social/tutor-requests/route'),
    {
      action: 'ask',
      learner: 'ann',
      tutor: 'tom',
      course: 'math',
      rangeStart: 1,
      rangeEnd: 2,
      mode: 'single',
    },
  ],
  [
    'social/tutor-sessions',
    () => import('../../src/server/handlers/social/tutor-sessions/route'),
    { action: 'confirm', alias: 'ann', sessionId: 'nope' },
  ],
  [
    'social/tutor-attendance',
    () => import('../../src/server/handlers/social/tutor-attendance/route'),
    { action: 'join', alias: 'ann', sessionId: 'nope' },
  ],
  [
    'social/tutor-negotiation',
    () => import('../../src/server/handlers/social/tutor-negotiation/route'),
    { action: 'cap', alias: 'ann', cap: 3 },
  ],
  [
    'social/safeguarding',
    () => import('../../src/server/handlers/social/safeguarding/route'),
    { action: 'check', alias: 'ann', check: 'account_standing' },
  ],
  [
    'social/buddies',
    () => import('../../src/server/handlers/social/buddies/route'),
    { action: 'invite', alias: 'ann', buddy: 'bob', courseId: 'c1' },
  ],
  [
    'social/presence',
    () => import('../../src/server/handlers/social/presence/route'),
    { action: 'beat', guildId: 1, alias: 'ann' },
  ],
  [
    'social/limits',
    () => import('../../src/server/handlers/social/limits/route'),
    { action: 'lift', guildId: 1, alias: 'ann', target: 'bob', reason: 'mistake' },
  ],
  [
    'social/community-items',
    () => import('../../src/server/handlers/social/community-items/route'),
    {
      action: 'share',
      guildId: 1,
      alias: 'ann',
      kind: 'deck',
      language: 'en',
      rightsConfirmed: true,
      cards: [{ prompt: '2 + 2', answer: '4' }],
    },
  ],
  [
    'social/guilds',
    () => import('../../src/server/handlers/social/guilds/route'),
    { action: 'create', name: 'Club', tag: 'CL', leaderAlias: 'ann' },
  ],
  [
    'social/guild-roles',
    () => import('../../src/server/handlers/social/guild-roles/route'),
    { action: 'promote', guildId: 1, alias: 'ann', target: 'bob', to: 'officer' },
  ],
  [
    'social/guild-waitlist',
    () => import('../../src/server/handlers/social/guild-waitlist/route'),
    { action: 'join', guildId: 1, alias: 'ann' },
  ],
  [
    'social/guild-requests',
    () => import('../../src/server/handlers/social/guild-requests/route'),
    { action: 'request', guildId: 1, alias: 'ann' },
  ],
  [
    'social/guild-invites',
    () => import('../../src/server/handlers/social/guild-invites/route'),
    { action: 'create', guildId: 1, alias: 'ann', lifetimeHours: 24 },
  ],
  [
    'social/guild-leaving',
    () => import('../../src/server/handlers/social/guild-leaving/route'),
    { action: 'leave', guildId: 1, alias: 'ann', successor: 'bob' },
  ],
  [
    'social/guild-reports',
    () => import('../../src/server/handlers/social/guild-reports/route'),
    { action: 'file', guildId: 1, alias: 'ann', itemKey: 'k', reason: 'spam', currentText: 't' },
  ],
  [
    'social/enforcement',
    () => import('../../src/server/handlers/social/enforcement/route'),
    { action: 'apply', guildId: 1, alias: 'ann', target: 'bob', kind: 'warn', reason: 'spam' },
  ],
  [
    'social/reports',
    () => import('../../src/server/handlers/social/reports/route'),
    { action: 'file', alias: 'ann', subjectKind: 'group', subjectId: 'g1', category: 'harassment' },
  ],
  [
    'social/copyright',
    () => import('../../src/server/handlers/social/copyright/route'),
    { action: 'publish', itemId: 'i1', alias: 'ann', rightsConfirmed: true },
  ],
  [
    'social/shared-decks',
    () => import('../../src/server/handlers/social/shared-decks/route'),
    { action: 'share', guildId: 1, deckId: 1, alias: 'ann' },
  ],
  [
    'social/group-messages',
    () => import('../../src/server/handlers/social/group-messages/route'),
    { action: 'post', guildId: 1, alias: 'ann', body: 'hi', members: [] },
  ],
  [
    'curriculum/enrolments',
    () => import('../../src/server/handlers/curriculum/enrolments/route'),
    { action: 'enrol', courseId: 1 },
  ],
  [
    'curriculum/teaching',
    () => import('../../src/server/handlers/curriculum/teaching/route'),
    { action: 'remove', courseId: 1, teacherId: 'someone' },
  ],
]

export const GETS: [string, () => Promise<RouteModule>, string][] = [
  ['social/tutors', () => import('../../src/server/handlers/social/tutors/route'), ''],
  [
    'social/tutor-requests',
    () => import('../../src/server/handlers/social/tutor-requests/route'),
    '',
  ],
  [
    'social/tutor-sessions',
    () => import('../../src/server/handlers/social/tutor-sessions/route'),
    '',
  ],
  [
    'social/tutor-attendance',
    () => import('../../src/server/handlers/social/tutor-attendance/route'),
    '?sessionId=nope',
  ],
  [
    'social/tutor-negotiation',
    () => import('../../src/server/handlers/social/tutor-negotiation/route'),
    '?tutor=tom',
  ],
  ['social/safeguarding', () => import('../../src/server/handlers/social/safeguarding/route'), ''],
  ['social/buddies', () => import('../../src/server/handlers/social/buddies/route'), ''],
  ['social/limits', () => import('../../src/server/handlers/social/limits/route'), ''],
  [
    'social/presence',
    () => import('../../src/server/handlers/social/presence/route'),
    '?guildId=1',
  ],
  ['social/guilds', () => import('../../src/server/handlers/social/guilds/route'), '?guildId=1'],
  [
    'social/guild-waitlist',
    () => import('../../src/server/handlers/social/guild-waitlist/route'),
    '?guildId=1',
  ],
  [
    'social/guild-requests',
    () => import('../../src/server/handlers/social/guild-requests/route'),
    '?guildId=1',
  ],
  [
    'social/guild-reports',
    () => import('../../src/server/handlers/social/guild-reports/route'),
    '?guildId=1',
  ],
  [
    'social/enforcement',
    () => import('../../src/server/handlers/social/enforcement/route'),
    '?guildId=1',
  ],
  [
    'social/group-messages',
    () => import('../../src/server/handlers/social/group-messages/route'),
    '?guildId=1',
  ],
  ['social/reports', () => import('../../src/server/handlers/social/reports/route'), ''],
  [
    'social/moderation-log',
    () => import('../../src/server/handlers/social/moderation-log/route'),
    '?guildId=1',
  ],
  [
    'social/community-items',
    () => import('../../src/server/handlers/social/community-items/route'),
    '?guildId=1',
  ],
  [
    'social/shared-decks',
    () => import('../../src/server/handlers/social/shared-decks/route'),
    '?guildId=1',
  ],
  [
    'curriculum/result',
    () => import('../../src/server/handlers/curriculum/result/route'),
    '?submissionId=1',
  ],
  [
    'curriculum/enrolments',
    () => import('../../src/server/handlers/curriculum/enrolments/route'),
    '?courseId=c1',
  ],
  [
    'curriculum/teaching',
    () => import('../../src/server/handlers/curriculum/teaching/route'),
    '?courseId=1',
  ],
]
