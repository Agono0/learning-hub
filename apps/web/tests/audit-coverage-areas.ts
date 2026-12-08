/**
 * Which writes each area of the handler tree makes, and which of them a second party is on the
 * other side of.
 *
 * `workspace-audit-coverage.test.ts` reads this file. An area is one top-level segment of a handler
 * path. `families` is the exact list of `@learning-hub/db` modules that area's un-audited handlers
 * write through, by module: the gate fails when a handler writes through a family its area does not
 * name, so the list cannot go stale in the direction that matters.
 *
 * `marker` is the second-party test for that area, and it is tested per handler, not per area: a
 * handler whose path, write family or the tables that family touches matches its area's marker is a
 * write with someone else on the other side of it, and an area reason may not absorb it. Those
 * handlers are named one per row in `SECOND_PARTY_QUEUE` below.
 *
 * The markers are authored per area because one global pattern leaks in both directions: it catches
 * `collections` through its `collectionShares` table, and it misses `leagues`, which writes
 * `leaguePlayers` and is plainly social. Each marker therefore names the tables that would put
 * another person on the other side of a write in that area, read from the module that writes them.
 *
 * Nothing here is a coverage claim. Every handler named in the queue appends no chain row today; the
 * queue is the work, and the gate holds it as a one-way ratchet.
 */

export interface AreaReason {
  readonly area: string
  readonly families: readonly string[]
  readonly marker: RegExp
  readonly reason: string
}

/** One row per area, in path order. `families` is what the area's un-audited handlers write. */
export const AREAS: readonly AreaReason[] = [
  {
    area: 'admin',
    families: ['workspace-audit-trail'],
    marker: /shared|recipient/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'ai',
    families: ['canvas', 'raw'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'ambient',
    families: ['mixer-presets'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'anki',
    families: ['knowledge-graph'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'arena',
    families: ['arena', 'world'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'assignments',
    families: [],
    marker: /.*/i,
    reason:
      'Every handler here decides something about another person - a page assignment given to a member, or the turn-in that answers it. Each is queued.',
  },
  {
    area: 'audio',
    families: ['circadian'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'auth',
    families: ['auth-sessions'],
    marker: /revokeOther|otherUser|another/i,
    reason:
      'The actor\'s own sessions and their own sign-in state. Revoking another user\'s session, or anything that changes someone else\'s access, matches the marker and is queued.',
  },
  {
    area: 'automations',
    families: ['automation-executors'],
    marker: /shared|member|recipient/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'backup',
    families: ['backup-schedule', 'pages'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'blocks',
    families: ['blocks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'calendar-feed-tokens',
    families: ['calendar-feed-tokens'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'calendar-feeds',
    families: ['time-prefs'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'canvas',
    families: ['canvas', 'canvas-views'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'capture',
    families: ['capture-inbox', 'power-tools'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'cards',
    families: ['card-note', 'card-versions', 'deck-change-log', 'notes', 'raw', 'sync-meta'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'categorization',
    families: ['prototype-exemplar'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'channels',
    families: [],
    marker: /channel|report/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'cognitive',
    families: ['cognitive-telemetry', 'gkt'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'comments',
    families: [],
    marker: /.*/i,
    reason:
      'A comment is written for another person to read and carries their name in the thread. Each handler here is queued.',
  },
  {
    area: 'commitments',
    families: ['commitments'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'context-variability',
    families: ['context-variability'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'course-authoring',
    families: [],
    marker: /.*/i,
    reason:
      'Changelog entries, release notes and feedback replies are read by learners and by the people who reported the issue. Each handler here is queued.',
  },
  {
    area: 'courses',
    families: [],
    marker: /courseTeachers|enrol|enroll|notice/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'curriculum',
    families: ['knowledge-graph', 'raw'],
    marker: /assignments|submissions|enrol|grading|marks|moderation|gradebook|extensions|announcements|certificate|accommodation|discussion|question|answer|review|peer|turnIn|pageTurnIns|courseTeachers|courseAccessNotices|placement|blueprint|bank/i,
    reason:
      'The actor\'s own study state - their own lesson progress, their own practice and their own exam plans. Grades, marks, moderation, submissions, enrolments, extensions, announcements, discussion and anything that decides another learner\'s standing match the marker and are queued.',
  },
  {
    area: 'database-templates',
    families: ['database-templates'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'databases',
    families: ['database-rows', 'databases'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'deck-presets',
    families: ['deck-presets'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'decks',
    families: ['deck-change-log', 'deck-daily-goal', 'deck-presets', 'deck-weekly-pattern', 'raw', 'sync-meta'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'deletion-restore',
    families: ['content-restore'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'designs',
    families: [],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'dialectic',
    families: ['dialectic'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'distractions',
    families: ['focus-extras'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'dual-coding',
    families: ['dual-coding-sketches', 'raw'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'elaborative-interrogation',
    families: ['elaborative-interrogation'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'embeddings',
    families: ['power-tools'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'exam-attempts',
    families: [],
    marker: /attempt|mark|integrity|oral|shared/i,
    reason:
      'The actor\'s own attempt at their own exam. An integrity finding, an oral defence note or a mark that another person reads matches the marker and is queued.',
  },
  {
    area: 'exam-prep',
    families: [],
    marker: /examPlanAccepts|plannedBlocks|acceptExamPlan|savedExamPlans|prepPlanVersions.*shared/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'exam-profiles',
    families: [],
    marker: /blueprint|bank|pin/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'f',
    families: [],
    marker: /.*/i,
    reason:
      'A public form start and submit are a respondent\'s writes, and the respondent is not the owner of the form. Each handler here is queued.',
  },
  {
    area: 'focus',
    families: ['focus-blocklist', 'focus-lock', 'raw', 'review-service'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'forms',
    families: [],
    marker: /.*/i,
    reason:
      'A form is filled in by someone other than the person who owns it, and its submissions, identities and audit log are that person\'s data. Each handler here is queued.',
  },
  {
    area: 'friction',
    families: ['raw'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'goals',
    families: ['goals'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'graph',
    families: ['graph-presets'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'habits',
    families: ['habit-plans', 'habits'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'highlights',
    families: ['annotations'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'home',
    families: ['home-prefs', 'workspace-home-notes'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'hooks',
    families: [],
    marker: /shared|member|recipient/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'hud',
    families: ['power-tools'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'ideas',
    families: ['canvas', 'ideas'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'import',
    families: ['deck-change-log', 'raw'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'interference',
    families: ['interference'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'journal',
    families: ['journal', 'journal-ai-consent', 'journal-reflections'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'layouts',
    families: ['designer-layouts'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'leagues',
    families: [],
    marker: /leaguePlayers|leagueDuels|leagueTournaments|leagueSeasons|leagueEloEvents|leagueAchievements|leagueRemoteLinks|leagueRemoteQueues/i,
    reason:
      'Each write here is the actor\'s own entry in a league they are in: their own duel, their own row, their own season progress. A handler that writes another player\'s row, a duel result between two people, or a tournament placing matches the marker and is queued.',
  },
  {
    area: 'link-index',
    families: ['link-index', 'link-index-quarantine'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'marketplace',
    families: [],
    marker: /.*/i,
    reason:
      'A listing, an install and a report all put one person\'s work in front of another. Each handler here is queued.',
  },
  {
    area: 'mindmaps',
    families: ['visual'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'nearby',
    families: [],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'note-properties',
    families: ['note-system', 'pages'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'note-templates',
    families: ['note-system'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'notes',
    families: ['notes', 'notes-import'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'notifications',
    families: ['digest-settings', 'notification-snoozes'],
    marker: /digestSubscribers|pushSubscriptions|reminderLog|notificationLog/i,
    reason:
      'The actor\'s own notification preferences and their own snoozes. Anything that sends a message to another person, or sets what a whole workspace receives, matches the marker and is queued.',
  },
  {
    area: 'onboarding',
    families: ['onboarding-tips', 'placement', 'raw'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'one-time',
    families: ['one-time-secrets'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'online',
    families: ['community-items', 'online', 'online-themes'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'operator',
    families: [],
    marker: /.*/i,
    reason:
      'An operator action is taken on someone else\'s workspace and its grants are read by other people. Each handler here is queued.',
  },
  {
    area: 'pages',
    families: ['blocks', 'daily-notes', 'external-link-checks', 'human-ids', 'new-page-settings', 'page-aliases', 'page-graph', 'page-learning-plans', 'page-link-annotations', 'page-relations', 'page-slugs', 'page-template-applications', 'page-unread', 'pages'],
    marker: /pageShareGrants|pageGuests|guestPageAccess|pageGrantChanges|pageApprovalRequests|reviewVotes|pageSuggestions|pageTurnIns|comment|accessRequest|peerReview|publishedPages|publishedPageTokens|pageReports|workspaceMembers/i,
    reason:
      'The actor\'s own pages and the page furniture around them - blocks, aliases, slugs, relations, history, link annotations, unread state, templates applied to their own page. Sharing, guest access, approval, suggestions from another person and comments match the marker and are queued.',
  },
  {
    area: 'palace',
    families: ['memory'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'periodic-notes',
    families: ['note-system'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'physio',
    families: ['physio', 'priming'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'planner',
    families: ['planned-block-removal', 'planned-blocks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'prototype-exemplar',
    families: ['prototype-exemplar'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'public',
    families: [],
    marker: /.*/i,
    reason:
      'A public page report comes from a reader the owner does not know. Each handler here is queued.',
  },
  {
    area: 'push',
    families: ['reminders'],
    marker: /recipient|other|another/i,
    reason:
      'The actor\'s own push subscriptions and reminder log: the device is the actor\'s and the reminder is addressed to them. A push sent to another person matches the marker and is queued.',
  },
  {
    area: 'quotes',
    families: ['quotes'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'raids',
    families: ['party-raids'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'reading',
    families: ['capture-organize', 'exposure', 'raw', 'reading', 'reading-book', 'source-trash'],
    marker: /shared|guild|community/i,
    reason:
      'The actor\'s own sources, highlights and reading position in their own library. A highlight another person can see, or a source shared into a guild, matches the marker and is queued.',
  },
  {
    area: 'reminders',
    families: ['reminders'],
    marker: /recipient|other|another/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'reports',
    families: [],
    marker: /report/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'representations',
    families: ['raw'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'resurface',
    families: ['learner-study-state'],
    marker: /shared|recipient/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'retrieval-forgetting',
    families: ['retrieval-forgetting'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'reviews',
    families: [],
    marker: /.*/i,
    reason:
      'A review request and its approval are a decision about another person\'s work. Each handler here is queued.',
  },
  {
    area: 'scenes',
    families: ['scenes'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'search',
    families: ['saved-search-runs'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'security',
    families: ['file-scans'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'selections',
    families: ['saved-selections'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'self-explanation',
    families: ['raw'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'session-notes',
    families: ['session-notes'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'sessions',
    families: ['session-notes', 'sessions'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'settings',
    families: ['history-retention', 'raw'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'share',
    families: ['deck-change-log', 'raw'],
    marker: /planShares|planShareInvites|shareChannel|sharedDeck/i,
    reason:
      'The actor\'s own import of something shared with them. Anything that creates or widens what another person can see matches the marker and is queued.',
  },
  {
    area: 'share-channels',
    families: [],
    marker: /.*/i,
    reason:
      'A channel collection is what subscribers receive. Each handler here is queued.',
  },
  {
    area: 'skill-graph',
    families: ['skill-graph'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'snapshots',
    families: ['capture-snapshot'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'social',
    families: [],
    marker: /friends|bossBattles|guild|buddy|tutor|safeguard|community|shared|group|message|mentions|leaderboard/i,
    reason:
      'The actor\'s own profile, presence and settings. Anything here that another person receives or is judged by - a guild membership, an invite, a buddy pairing, a tutor booking, a shared deck, a community listing - matches the marker and is queued.',
  },
  {
    area: 'spatial',
    families: ['palace3d', 'spatial-attempts'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'streak-pauses',
    families: ['time-prefs'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'streaks',
    families: ['raw', 'review-service'],
    marker: /shared|recipient/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'study-plan',
    families: ['study-plan'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'sync',
    families: ['sync-meta', 'sync-status'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'task-templates',
    families: ['task-templates'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'tasks',
    families: ['import-batches', 'task-paste', 'tasks'],
    marker: /assignee|assignedTo|sharedWith|member/i,
    reason:
      'The actor\'s own tasks and the sections, tags, views, reminders and time logs around them. Assigning a task to another person, or sharing a project, matches the marker and is queued.',
  },
  {
    area: 'tasks-attachments',
    families: ['tasks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'tasks-counters',
    families: ['tasks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'tasks-metrics',
    families: ['tasks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'tasks-projects',
    families: ['tasks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'tasks-reminders',
    families: ['tasks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'tasks-repeat-cfgs',
    families: ['tasks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'tasks-sections',
    families: ['tasks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'tasks-tags',
    families: ['tasks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'tasks-time',
    families: ['tasks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'tasks-views',
    families: ['tasks'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'templates',
    families: ['page-templates', 'pages'],
    marker: /templateInstalls|templateInstallUpdates|templateInstallSnapshots|templateReleases/i,
    reason:
      'The actor\'s own drafts and their own installs of someone else\'s template. A release that other people\'s installs will receive, or an install belonging to another workspace, matches the marker and is queued.',
  },
  {
    area: 'terms',
    families: ['terms'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'themes',
    families: ['theme-collections'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'v1',
    families: [],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'vault',
    families: ['vault', 'vault-health', 'vault-versions'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'webhooks',
    families: ['automation-executors'],
    marker: /shared|member|recipient/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'widget-presets',
    families: ['ink'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'workload',
    families: ['raw'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
  {
    area: 'workspace-welcome',
    families: [],
    marker: /.*/i,
    reason:
      'Entering a workspace writes the member row another person sees. Queued.',
  },
  {
    area: 'workspaces',
    families: ['workspace-presence', 'workspaces'],
    marker: /workspaceMembers|grant|invite/i,
    reason:
      'The actor\'s own view of a workspace they are already in. Membership, grants and invites match the marker and are queued.',
  },
  {
    area: 'world',
    families: ['world'],
    marker: /share|shared|invite|grant|publish|notify|assign|assignedTo|enrol|enroll|delegate|member|guest|recipient|subscriber|friend|collaborat|comment|mention|message|send/i,
    reason:
      'The actor\'s own rows: every write here is keyed to the actor in their own workspace, nothing is shown to another person, and nothing changes anyone else\'s access, standing or record.',
  },
]

export interface QueueEntry {
  /** The handler path, as the registry names it. */
  readonly path: string
  /** The db module it writes through with no chain row. */
  readonly family: string
  /** The tables that module writes, which are where the second party appears. */
  readonly writes: readonly string[]
}

/**
 * The second-party writes with no chain row, one row per handler.
 *
 * This is a work queue, not a list of reasons. Each row is a write a second party is on the other
 * side of, and the fix is a chain row or a reason of its own, not an entry that stays here. The gate
 * holds the length of this list and fails when a second-party write appears that is not named here,
 * and it also fails when a row here stops being a finding - so the list can only fall, and it cannot
 * carry a row that is no longer true.
 */
export const SECOND_PARTY_QUEUE: readonly QueueEntry[] = [
  { path: 'assignments/[id]/submissions', family: 'page-assignments', writes: ['pageAssignments'] },
  { path: 'channels/[id]/reports', family: 'raw', writes: ['<raw handle write>'] },
  { path: 'comments/[id]', family: 'comments', writes: ['commentThreads', 'commentComments', 'commentMentions'] },
  { path: 'comments/inbox/read', family: 'comment-inbox', writes: ['commentInboxState', 'commentPageWatches'] },
  { path: 'course-authoring', family: 'course-authoring', writes: ['courseChangelogEntries', 'courseReleaseNotes', 'courseFeedbackNotes', 'courseFeedbackReplies', 'courseFeedbackIssues', 'itemReports', 'itemCorrections'] },
  { path: 'curriculum/announcements', family: 'announcements', writes: ['courseNotificationLevels', 'courseAnnouncementDeliveries', 'notificationLog', 'courseAnnouncements'] },
  { path: 'curriculum/certificate-lifecycle', family: 'certificate-lifecycle', writes: ['certificateAuditLog', 'courseCertificateValidity', 'certificateHistory', 'certificates'] },
  { path: 'curriculum/discussion', family: 'discussion-answers', writes: ['courseAnswers'] },
  { path: 'curriculum/enrolments', family: 'enrollments', writes: ['enrollments', 'courses'] },
  { path: 'curriculum/extensions', family: 'extensions', writes: ['extensionsTable'] },
  { path: 'curriculum/gradebook', family: 'gradebook', writes: ['gradeHistory', 'gradeCategories', 'gradePeriods', 'gradeItems', 'gradebookSettings'] },
  { path: 'curriculum/grading', family: 'grading', writes: ['feedback', 'gradeChanges', 'regradeRequests', 'gradebookExports'] },
  { path: 'curriculum/lessons/[id]', family: 'learning', writes: ['lessonProgress', 'lessons', 'courseProjectStages', 'courseExamAttempts', 'certificates'] },
  { path: 'curriculum/marks', family: 'marks', writes: ['courseScales', 'rubrics', 'attemptMarks'] },
  { path: 'curriculum/practice', family: 'learning', writes: ['lessonProgress', 'lessons', 'courseProjectStages', 'courseExamAttempts', 'certificates'] },
  { path: 'curriculum/stages/[id]', family: 'learning', writes: ['lessonProgress', 'lessons', 'courseProjectStages', 'courseExamAttempts', 'certificates'] },
  { path: 'exam-attempts/[id]/integrity', family: 'raw', writes: ['<raw handle write>'] },
  { path: 'exam-attempts/[id]/oral', family: 'raw', writes: ['<raw handle write>'] },
  { path: 'exam-prep/accept', family: 'exam-plan-accepts', writes: ['examPlanAccepts', 'plannedBlocks'] },
  { path: 'exam-prep/plan', family: 'saved-exam-plans', writes: ['savedExamPlans', 'plannedBlocks', 'examPlanAccepts'] },
  { path: 'exam-prep/plan/regenerate', family: 'saved-exam-plans', writes: ['savedExamPlans', 'plannedBlocks', 'examPlanAccepts'] },
  { path: 'exam-profiles/templates', family: 'exam-blueprints', writes: ['examBlueprints'] },
  { path: 'f/[publicId]/submit', family: 'automation-executors', writes: [] },
  { path: 'forms', family: 'forms', writes: ['formEmbeds', 'value', 'forms', 'formFields', 'formVersions', 'formSubmissionKeys', 'formSubmissionTokens', 'formDrafts', 'formAbuseEvents', 'formUploads', 'formAttempts', 'formSubmissions', 'formAuditLog', 'formDeletionRequests', 'formUploadBlobs', 'formResponseIdentities'] },
  { path: 'forms/[id]/embed', family: 'forms', writes: ['formEmbeds', 'value', 'forms', 'formFields', 'formVersions', 'formSubmissionKeys', 'formSubmissionTokens', 'formDrafts', 'formAbuseEvents', 'formUploads', 'formAttempts', 'formSubmissions', 'formAuditLog', 'formDeletionRequests', 'formUploadBlobs', 'formResponseIdentities'] },
  { path: 'forms/[id]/publish', family: 'forms', writes: ['formEmbeds', 'value', 'forms', 'formFields', 'formVersions', 'formSubmissionKeys', 'formSubmissionTokens', 'formDrafts', 'formAbuseEvents', 'formUploads', 'formAttempts', 'formSubmissions', 'formAuditLog', 'formDeletionRequests', 'formUploadBlobs', 'formResponseIdentities'] },
  { path: 'forms/[id]/purge-burst', family: 'forms', writes: ['formEmbeds', 'value', 'forms', 'formFields', 'formVersions', 'formSubmissionKeys', 'formSubmissionTokens', 'formDrafts', 'formAbuseEvents', 'formUploads', 'formAttempts', 'formSubmissions', 'formAuditLog', 'formDeletionRequests', 'formUploadBlobs', 'formResponseIdentities'] },
  { path: 'forms/[id]/versions/[versionId]/restore', family: 'forms', writes: ['formEmbeds', 'value', 'forms', 'formFields', 'formVersions', 'formSubmissionKeys', 'formSubmissionTokens', 'formDrafts', 'formAbuseEvents', 'formUploads', 'formAttempts', 'formSubmissions', 'formAuditLog', 'formDeletionRequests', 'formUploadBlobs', 'formResponseIdentities'] },
  { path: 'leagues', family: 'leagues', writes: ['leagues', 'leaguePlayers', 'leagueActivityCursors', 'leagueRounds', 'leagueSeasons', 'leagueDuels', 'leagueEloEvents', 'leagueTournaments', 'leagueAchievements'] },
  { path: 'leagues/remote', family: 'league-remote', writes: ['leagueRemoteLinks', 'leagueRemoteQueues'] },
  { path: 'marketplace', family: 'marketplace', writes: ['marketplaceListings', 'designVersions', 'marketplaceInstalls'] },
  { path: 'marketplace/moderate', family: 'marketplace-trust', writes: ['libraryReports', 'libraryActions', 'marketplaceModerators'] },
  { path: 'marketplace/moderators', family: 'marketplace-trust', writes: ['libraryReports', 'libraryActions', 'marketplaceModerators'] },
  { path: 'marketplace/reports', family: 'marketplace-trust', writes: ['libraryReports', 'libraryActions', 'marketplaceModerators'] },
  { path: 'notifications/prefs', family: 'notification-center', writes: ['userSettings', 'notificationLog'] },
  { path: 'operator/actions', family: 'operator-actions', writes: ['operatorActions'] },
  { path: 'operator/grants', family: 'operator-actions', writes: ['operatorActions'] },
  { path: 'operator/grants/reads', family: 'operator-actions', writes: ['operatorActions'] },
  { path: 'pages/[id]/access-requests', family: 'access-requests', writes: ['accessRequests'] },
  { path: 'pages/[id]/comments', family: 'comments', writes: ['commentThreads', 'commentComments', 'commentMentions'] },
  { path: 'pages/[id]/freshness', family: 'page-workflow', writes: ['workspaceStatuses', 'pageStatus', 'pageApprovalRequests', 'reviewVotes', 'pageFreshness'] },
  { path: 'pages/[id]/peer-reviews', family: 'peer-reviews', writes: ['peerReviewRounds', 'peerReviewScores'] },
  { path: 'pages/[id]/publish', family: 'published-pages', writes: ['installSecrets', 'publishedPages', 'publishedPageTokens', 'pageReports'] },
  { path: 'pages/[id]/status', family: 'page-workflow', writes: ['workspaceStatuses', 'pageStatus', 'pageApprovalRequests', 'reviewVotes', 'pageFreshness'] },
  { path: 'pages/[id]/suggestions', family: 'page-suggestions', writes: ['pageSuggestions'] },
  { path: 'pages/[id]/suggestions/[suggestionId]/accept', family: 'page-suggestions', writes: ['pageSuggestions'] },
  { path: 'pages/[id]/threads', family: 'comments', writes: ['commentThreads', 'commentComments', 'commentMentions'] },
  { path: 'pages/statuses', family: 'page-workflow', writes: ['workspaceStatuses', 'pageStatus', 'pageApprovalRequests', 'reviewVotes', 'pageFreshness'] },
  { path: 'reports/[id]/dismiss', family: 'raw', writes: ['<raw handle write>'] },
  { path: 'reviews', family: 'reviews', writes: ['reviewRequests'] },
  { path: 'reviews/approvals', family: 'review-approvals', writes: ['reviewRules', 'reviewApprovals'] },
  { path: 'reviews/rules', family: 'review-approvals', writes: ['reviewRules', 'reviewApprovals'] },
  { path: 'share-channels', family: 'collections', writes: ['collections', 'collectionItems', 'collectionShares'] },
  { path: 'share/plan', family: 'plan-shares', writes: ['planShares', 'planShareInvites'] },
  { path: 'social/leaderboard', family: 'social', writes: ['bossBattles', 'friends'] },
  { path: 'social/leaderboard/sync', family: 'social', writes: ['bossBattles', 'friends'] },
  { path: 'social/tutor-negotiation', family: 'tutor-attendance', writes: ['tutorSessionJoins', 'tutorSessionCancellations', 'tutorWeeklyCaps', 'tutorRequestCounters', 'tutorRequests'] },
  { path: 'templates/drafts', family: 'template-builder', writes: ['templateDrafts', 'templateReleases', 'templateInstalls', 'templateInstallUpdates'] },
  { path: 'templates/installs', family: 'template-builder', writes: ['templateDrafts', 'templateReleases', 'templateInstalls', 'templateInstallUpdates'] },
  { path: 'templates/installs/[id]', family: 'template-updates', writes: ['templateReleases', 'templateInstalls', 'templateInstallSnapshots', 'templateInstallUpdates'] },
  { path: 'templates/releases', family: 'template-builder', writes: ['templateDrafts', 'templateReleases', 'templateInstalls', 'templateInstallUpdates'] },
  { path: 'templates/releases/[version]', family: 'template-updates', writes: ['templateReleases', 'templateInstalls', 'templateInstallSnapshots', 'templateInstallUpdates'] },
  { path: 'workspace-welcome', family: 'workspace-welcome', writes: ['workspaceMembers'] },
]
