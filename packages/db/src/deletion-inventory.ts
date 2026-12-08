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
 * What the verb follows, when the row is about a person (#7608):
 *   - a live credential nobody will be left to administer goes, even where it carries history worth
 *     keeping: a code that still works with no one left to revoke it is worse than a missing count;
 *   - shared structure or history that other people read is anonymised, because deleting it rewrites
 *     someone else's view of something they did not ask to change;
 *   - the person's own private preference or artifact is deleted.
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
  /**
   * `created_by` names the account that made the row, in the same id space the run binds, and it was
   * outside this list until #7608: seventeen tables carried it as their only personal column, so the
   * test below never asked about any of them and no run could reach a row in one. Adding it here is
   * what makes those seventeen decidable; every one of them now has a line in one of the two lists.
   */
  'created_by',
  /**
   * `principal_id` names the person a row is about, and it is the one column in this list whose value
   * space is not one thing (#8172). At its write sites it holds an actor id in some tables - a key,
   * a seat, a seen marker - and an address or a workspace member id in others, because those rows are
   * keyed by whoever the grant names rather than by the account that made it. It belongs here because
   * a table whose only person column it is must be asked about; a line can only be written for the
   * tables whose rows the run can match, and the rest carry an `OPERATIONAL_TABLES` reason saying
   * which id space they hold and what owns them instead. A line for one of those would match no rows
   * and read as a decision, which is worse than no line at all.
   */
  'principal_id',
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
  {
    table: 'question_bank_versions',
    key: 'created_by',
    action: 'anonymise',
    reason:
      'A version snapshot of a question bank is content other people study from, so the snapshot stays and the account that wrote it is replaced (#7608).',
  },
  {
    table: 'workspace_roles',
    key: 'created_by',
    action: 'anonymise',
    reason:
      'A role other members are assigned to outlives the account that defined it, so the definition stays and its creator is replaced (#7608).',
  },
  {
    table: 'comment_threads',
    key: 'created_by',
    action: 'anonymise',
    reason:
      'A comment thread is a conversation other people took part in, so the thread stays and the person who opened it is replaced rather than taking their replies out of the record (#7608).',
  },
  {
    table: 'review_rules',
    key: 'created_by',
    action: 'anonymise',
    reason:
      "A page's approval rule is something other people act on, so the rule stays and its creator is replaced (#7608).",
  },
  {
    table: 'page_suggestions',
    key: 'created_by',
    action: 'anonymise',
    reason:
      'A suggestion is what other people decide on, so it stays and the account that made it is replaced (#7608).',
  },
  {
    table: 'page_assignments',
    key: 'created_by',
    action: 'anonymise',
    reason:
      'An assignment carries who grades it and when the work is due, and people hand work in to it, so it stays and its creator is replaced (#7608).',
  },
  {
    table: 'exam_question_flags',
    key: 'created_by',
    action: 'anonymise',
    reason:
      "A flag is the learner's own note but a teacher can list it against the sitting, so it stays with the account replaced rather than disappearing from the teacher's view (#7608).",
  },
  {
    table: 'database_templates',
    key: 'created_by',
    action: 'anonymise',
    reason:
      'A database template is a workspace object other people build from, so it stays and its creator is replaced (#7608).',
  },
  {
    table: 'page_relations',
    key: 'created_by',
    action: 'anonymise',
    reason:
      'A pinned relation between two pages is structure other members see, so it stays and the person who pinned it is replaced: deleting it would change what they see in order to hide who made it (#7608).',
  },
  {
    table: 'mention_ignores',
    key: 'created_by',
    action: 'delete',
    reason:
      'Your own hide-this-mention preferences are yours alone and nothing else reads them, so they go with the account (#7608).',
  },
  {
    table: 'export_bundles',
    key: 'created_by',
    action: 'delete',
    reason:
      'An export bundle is your own artifact and expires on its own, so the row goes with the account (#7608).',
  },
  {
    table: 'export_schedules',
    key: 'created_by',
    action: 'delete',
    reason:
      'A scheduled export runs for you alone, so the schedule goes with the account (#7608).',
  },
  {
    table: 'share_links',
    key: 'created_by',
    action: 'delete',
    reason:
      'A share link is a working token with nobody left to revoke it, so it goes with the account even though only its hash is stored (#7608).',
  },
  {
    table: 'access_links',
    key: 'created_by',
    action: 'delete',
    reason:
      'A page access link is a working token with nobody left to revoke it, so it goes with the account (#7608).',
  },
  {
    table: 'guild_invites',
    key: 'created_by',
    action: 'delete',
    reason:
      'A guild invite is a working code with nobody left to revoke it, so it goes with the account; the use count it carried is knowingly lost with it (#7608).',
  },
  {
    table: 'api_keys',
    key: 'principal_id',
    action: 'delete',
    reason:
      'A key names its holder by actor id and carries scopes plus a revocation slot nobody will be left to use, so the key goes with the account (#8172).',
  },
  {
    table: 'site_editors',
    key: 'principal_id',
    action: 'delete',
    reason:
      'Editor access to a published site, named by actor id; there is nobody left to hold it, so it goes with the account (#8172).',
  },
  {
    table: 'page_seen_state',
    key: 'principal_id',
    action: 'delete',
    reason:
      'Your own seen marker for a page, named by actor id, and nothing else reads it (#8172).',
  },
  {
    table: 'page_block_edits',
    key: 'principal_id',
    action: 'delete',
    reason:
      'Your own record of which blocks you edited, named by actor id, and nothing else reads it (#8172).',
  },
  {
    table: 'page_change_dismissals',
    key: 'principal_id',
    action: 'delete',
    reason:
      'Your own dismissal of a page change notice, named by actor id, and nothing else reads it (#8172).',
  },
  {
    table: 'page_workspace_members',
    key: 'principal_id',
    action: 'delete',
    reason:
      'A seat in a page workspace, and `principal_id` there is the actor id itself: `pageMemberActor` returns that column as the actor a session is issued for, and the owner check passes an actor into the same column (#8172). With the account gone there is nobody to hold the seat, so it goes.',
  },
  {
    table: 'commitments',
    key: 'owner_id',
    action: 'delete',
    reason:
      'A commitment is your own goal and its progress, with no other person in the row, so it goes with the account.',
  },
  {
    table: 'journal_entries',
    key: 'user_id',
    action: 'delete',
    reason: 'A journal entry is yours alone and nothing else reads it, so it goes with the account.',
  },
  {
    table: 'study_days',
    key: 'user_id',
    action: 'delete',
    reason:
      'A study day records your own planned and done minutes, so it goes with the account rather than staying as an ownerless row.',
  },
  {
    table: 'quick_captures',
    key: 'owner_id',
    action: 'delete',
    reason:
      'A quick capture is something you wrote down for yourself before it was triaged, so it goes with the account.',
  },
  {
    table: 'capture_attachments',
    key: 'owner_id',
    action: 'delete',
    reason:
      'An attachment on one of your captures belongs to that capture, so it goes with the account.',
  },
  {
    table: 'capture_mail_addresses',
    key: 'owner_id',
    action: 'delete',
    reason:
      'A capture mail address is an inbox you were issued and can revoke; with the account gone there is nobody to receive at it, so it goes.',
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
    table: 'workspaces',
    key: 'created_by',
    reason:
      'The tenant of record itself. What happens to it depends on who is still in it, which no registry line can say, so #6163 decides it in `revokeAccountAccess`: ownership moves to the earliest surviving member, and a workspace whose creator was the last member is kept for the window and marked `read-only-deleting`. The restore half of #8156 is in `restore-account.ts`, which hands that workspace back by reverting the ref and the marker the deletion wrote; the purge is still owed.',
  },
  {
    table: 'access_grants',
    key: 'created_by',
    reason:
      'Two halves and the registry holds one: the rows that name the deleted person as `principal_id` are deleted, and the rows they created for other people stay with `created_by` replaced. A line cannot say "delete where they are the subject, anonymise where they are the author", so the revocation step owns it (#7608, and #8172 for the same column in ten more tables).',
  },
  {
    table: 'page_share_grants',
    key: 'principal_id',
    reason:
      'A page share names the person it is for, and the value at its write site is an address rather than an actor id, so a registry line keyed on `principal_id` would match no row and read as a decision (#8172). `revokeAccountAccess` owns it: a share naming the account is removed by matching every identifier the account is known by.',
  },
  {
    table: 'collection_shares',
    key: 'principal_id',
    reason:
      'A collection share names an address, not an actor id, so no registry line can match it (#8172). `revokeAccountAccess` owns it, the same way it owns a page share.',
  },
  {
    table: 'page_grant_changes',
    key: 'principal_id',
    reason:
      'The change log of a page\'s grants: `principal_id` is who the grant was for and `actor_id` is who changed it, and the first is not always an actor id (#8172). It is history a page\'s admins read, so both columns are replaced rather than the rows removed, which a registry line cannot say; `revokeAccountAccess` owns it.',
  },
  {
    table: 'audit_saved_filters',
    key: 'principal_id',
    reason:
      'A saved audit filter is the person\'s own, but it is stored under the workspace member row id its route resolves from their actor, not under the actor id, so a line keyed on `principal_id` would match no row (#8172). `revokeAccountAccess` removes it by the member rows it already holds, which are the same ids `memberIdForActor` returns.',
  },
  {
    table: 'deletion_requests',
    key: 'account_id',
    reason:
      'The request row itself. The run removes it inside the same transaction when the scope is the whole account, and keeps it (state completed) for a partial scope so the person can read what was done.',
  },
]
