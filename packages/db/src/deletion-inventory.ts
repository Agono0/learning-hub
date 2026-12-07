/**
 * The deletion registry, over this tree's real schema (spec 22.17, REL-1902).
 *
 * Every table here has a column that names a person: `user_id`, `owner_id`, `account_id` or
 * `owner_principal_id`. A run scoped to an account can only reach a row through one of those
 * columns, so that is the rule the list is built on, and
 * `packages/db/tests/deletion-inventory.test.ts` reads the drizzle schema and fails when a table
 * grows a personal key without a decision here. `owner_principal_id` was added to that rule after
 * #3811: it holds the same actor id the run binds (`principal.actorId`), and while it was outside
 * the rule no registry line could reach a page's author.
 *
 * What the rest of the tree is: a local-first database where the person's own content (notes,
 * cards, decks, revlog) carries no account column at all, because one device holds one person's
 * library. Those tables are removed with the database, not row by row by this run, and the test
 * states that boundary rather than leaving it implicit. The `keep_total` action stays in the type
 * for a total that carries no account column; no table in this tree needs it today.
 *
 * Actions are a rule, not a preference:
 *   delete               the row is the person's own data or state, and no other person's record
 *                        depends on it.
 *   anonymise            the row is a record of something that involved other people or a score, so
 *                        removing it would rewrite someone else's history; the identifier is
 *                        replaced and the row stays.
 *   keep_for_retention   a record issued to the person, kept for its own window because its
 *                        snapshot is what makes it checkable.
 */
import type { RegistryEntry } from '@learning-hub/core/deletion/registry'

/**
 * The columns that name a person in this schema. `owner_principal_id` is `workspace_pages`'s author
 * column: the same actor id the run binds, under a name the rule did not know about until #3811, so
 * a page's author could not be anonymised by any registry line.
 */
export const PERSONAL_KEY_COLUMNS = [
  'user_id',
  'owner_id',
  'account_id',
  'owner_principal_id',
] as const
export type PersonalKeyColumn = (typeof PERSONAL_KEY_COLUMNS)[number]

export const DELETION_INVENTORY: readonly RegistryEntry[] = [
  {
    table: 'course_announcement_deliveries',
    key: 'user_id',
    action: 'delete',
    reason: 'Your course announcement delivery state is removed with your account.',
  },
  {
    table: 'course_notification_levels',
    key: 'user_id',
    action: 'delete',
    reason: 'Your course announcement notification preferences are removed with your account.',
  },
  {
    table: 'course_teaching_adaptations',
    key: 'user_id',
    action: 'delete',
    reason: 'The adaptations your profile applied to a course are removed.',
  },
  {
    table: 'lesson_progress',
    key: 'user_id',
    action: 'delete',
    reason: "Your progress through a course's lessons is removed.",
  },
  {
    table: 'question_banks',
    key: 'owner_id',
    action: 'delete',
    reason: 'Question banks you authored are removed.',
  },
  {
    table: 'certificates',
    key: 'user_id',
    action: 'keep_for_retention',
    reason:
      'Kept for its own retention window, because a certificate is a record issued to you and its snapshot is what makes it checkable.',
  },
  {
    table: 'online_identity',
    key: 'user_id',
    action: 'delete',
    reason: 'Your online identity and its keys are removed.',
  },
  {
    table: 'user_avatars',
    key: 'user_id',
    action: 'delete',
    reason: 'Your avatar is removed.',
  },
  {
    table: 'forest_plots',
    key: 'user_id',
    action: 'delete',
    reason: 'Your forest plot is removed.',
  },
  {
    table: 'study_coin_ledger',
    key: 'user_id',
    action: 'delete',
    reason: 'Your coin ledger is removed.',
  },
  {
    table: 'arena_sessions',
    key: 'user_id',
    action: 'delete',
    reason: 'Your arena sessions are removed.',
  },
  {
    table: 'arena_runs',
    key: 'user_id',
    action: 'delete',
    reason: 'Your arena runs are removed.',
  },
  {
    table: 'user_world_settings',
    key: 'user_id',
    action: 'delete',
    reason: 'Your world settings are removed.',
  },
  {
    table: 'digest_settings',
    key: 'user_id',
    action: 'delete',
    reason: 'Your digest settings are removed.',
  },
  {
    table: 'forms',
    key: 'owner_id',
    action: 'anonymise',
    reason:
      "Kept with your identifier replaced, because other people's answers point at this form.",
  },
  {
    table: 'comment_reactions',
    key: 'user_id',
    action: 'anonymise',
    reason:
      "Kept with your identifier replaced, because a reaction is counted on someone else's comment.",
  },
  {
    table: 'comment_mentions',
    key: 'user_id',
    action: 'anonymise',
    reason:
      "Kept with your identifier replaced, because a mention sits inside someone else's comment.",
  },
  {
    table: 'digest_runs',
    key: 'user_id',
    action: 'delete',
    reason: 'Your digest runs are removed.',
  },
  {
    table: 'digest_deliveries',
    key: 'user_id',
    action: 'delete',
    reason: 'Your digest deliveries are removed.',
  },
  {
    table: 'comment_inbox_state',
    key: 'user_id',
    action: 'delete',
    reason: 'Your comment inbox state is removed.',
  },
  {
    table: 'comment_page_watches',
    key: 'user_id',
    action: 'delete',
    reason: 'Your page watches are removed.',
  },
  {
    table: 'access_requests',
    key: 'user_id',
    action: 'delete',
    reason: 'Your pending access requests are removed.',
  },
  {
    table: 'page_guests',
    key: 'user_id',
    action: 'delete',
    reason: "Your guest access to other people's pages is removed.",
  },
  {
    table: 'course_prerequisite_exceptions',
    key: 'user_id',
    action: 'delete',
    reason: 'Your prerequisite exceptions are removed.',
  },
  {
    table: 'course_notices_sent',
    key: 'user_id',
    action: 'anonymise',
    reason:
      'Kept with your identifier replaced, because a notice that was sent is a record the course keeps.',
  },
  {
    table: 'automation_rules',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your automation rules are removed.',
  },
  {
    table: 'automation_notices',
    key: 'owner_id',
    action: 'anonymise',
    reason:
      'Kept with your identifier replaced, because a delivered notice is a record of what was sent.',
  },
  {
    table: 'automation_messages',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your automation messages are removed.',
  },
  {
    table: 'theme_collections',
    key: 'owner_id',
    action: 'delete',
    reason: 'Theme collections you authored are removed.',
  },
  {
    table: 'enrollments',
    key: 'user_id',
    action: 'delete',
    reason: 'Your course enrolments are removed.',
  },
  {
    table: 'submissions',
    key: 'user_id',
    action: 'anonymise',
    reason:
      "Kept with your identifier replaced, because a submission is marked against someone else's assignment.",
  },
  {
    table: 'extensions',
    key: 'user_id',
    action: 'delete',
    reason: 'Your assignment extensions are removed.',
  },
  {
    table: 'learner_record_notices',
    key: 'user_id',
    action: 'anonymise',
    reason:
      'Kept with your identifier replaced, because a learner-record notice is a record the course keeps.',
  },
  {
    table: 'accommodations',
    key: 'user_id',
    action: 'delete',
    reason: 'Your accommodations are removed.',
  },
  {
    table: 'attempt_runs',
    key: 'user_id',
    action: 'delete',
    reason: 'Your exam attempts are removed.',
  },
  {
    table: 'track_course_skips',
    key: 'user_id',
    action: 'delete',
    reason: 'Your skipped courses are removed.',
  },
  {
    table: 'course_access_notices',
    key: 'user_id',
    action: 'anonymise',
    reason:
      'Kept with your identifier replaced, because an access notice is a record the course keeps.',
  },
  {
    table: 'graph_filters',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your graph filters are removed.',
  },
  {
    table: 'graph_presets',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your graph presets are removed.',
  },
  {
    table: 'ink_pages',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your ink pages are removed.',
  },
  {
    table: 'ink_presets',
    key: 'user_id',
    action: 'delete',
    reason: 'Your pen presets are removed.',
  },
  {
    table: 'practice_studio_sessions',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your practice studio sessions are removed.',
  },
  {
    table: 'practice_studio_attempts',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your practice studio attempts are removed.',
  },
  {
    table: 'bookmark_groups',
    key: 'user_id',
    action: 'delete',
    reason: 'Your bookmark groups are removed.',
  },
  {
    table: 'bookmarks',
    key: 'user_id',
    action: 'delete',
    reason: 'Your bookmarks are removed.',
  },
  {
    table: 'tutor_practice_sessions',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your tutoring sessions are removed.',
  },
  {
    table: 'collections',
    key: 'owner_id',
    action: 'delete',
    reason: 'Collections you authored are removed.',
  },
  {
    table: 'presence_sessions',
    key: 'user_id',
    action: 'delete',
    reason: 'Your presence sessions are removed.',
  },
  {
    table: 'related_hidden',
    key: 'user_id',
    action: 'delete',
    reason: 'Your hidden suggestions are removed.',
  },
  {
    table: 'one_time_secrets',
    key: 'owner_id',
    action: 'delete',
    reason: 'One-time secrets you created are removed.',
  },
  {
    table: 'review_votes',
    key: 'user_id',
    action: 'anonymise',
    reason:
      "Kept with your identifier replaced, because a vote is counted in someone else's review score.",
  },
  {
    table: 'weakness_snapshots',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your weakness snapshots are removed.',
  },
  {
    table: 'srl_sessions',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your self-regulated learning sessions are removed.',
  },
  {
    table: 'feature_flags',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your per-account feature choices are removed.',
  },
  {
    table: 'notification_routes',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your notification routes are removed.',
  },
  {
    table: 'ink_search_optin',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your ink search choice is removed.',
  },
  {
    table: 'ink_recognized_pages',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your recognized ink pages are removed.',
  },
  {
    table: 'plan_shares',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your plan shares are withdrawn.',
  },
  {
    table: 'onboarding_tips',
    key: 'owner_id',
    action: 'delete',
    reason: 'Your dismissed onboarding tips are removed.',
  },
  {
    table: 'plan_copies',
    key: 'owner_id',
    action: 'delete',
    reason: "Your copies of other people's plans are removed.",
  },
  {
    table: 'settings_sync_writes',
    key: 'account_id',
    action: 'delete',
    reason: 'Your settings sync log is removed.',
  },
  {
    table: 'placement_results',
    key: 'user_id',
    action: 'delete',
    reason: 'Your placement results are removed.',
  },
  {
    table: 'import_batches',
    key: 'user_id',
    action: 'delete',
    reason: 'Your import batches are removed.',
  },
  {
    table: 'skill_subjects',
    key: 'user_id',
    action: 'delete',
    reason: 'Your subject skill graph is removed.',
  },
  {
    table: 'import_manifests',
    key: 'owner_id',
    action: 'delete',
    reason: 'The manifest of each import batch you ran is removed with your account.',
  },
  {
    table: 'platform_intake_log',
    key: 'owner_id',
    action: 'delete',
    reason: 'The intake events recorded for your account are removed with your account.',
  },
  {
    table: 'workspace_pages',
    key: 'owner_principal_id',
    action: 'anonymise',
    reason:
      'A page in a shared workspace is a record other members can see, link to and build on, so removing it would rewrite their workspace; the author it names is replaced instead, and the page then stays gone: a restore refuses an anonymised row even inside the window (#3811).',
  },
]

/** The tables the run touches, in registry order. */
export function inventoryTables(): readonly string[] {
  return DELETION_INVENTORY.map((entry) => entry.table)
}

/**
 * Tables that carry a personal key and are not part of the plan, with the reason each one is
 * outside it. `packages/db/tests/deletion-inventory.test.ts` requires every keyed table in the
 * schema to be in exactly one of the two lists, so a new table cannot slip past this decision
 * without the test naming it.
 */
export const OPERATIONAL_TABLES: readonly {
  table: string
  key: PersonalKeyColumn
  reason: string
}[] = [
  {
    table: 'deletion_requests',
    key: 'account_id',
    reason:
      'The request row itself. The run removes it inside the same transaction when the scope is the whole account, and keeps it (state completed) for a partial scope so the person can read what was done.',
  },
]
