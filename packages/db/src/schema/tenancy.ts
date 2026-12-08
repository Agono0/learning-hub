/**
 * Every table's tenancy decision, one line per table (MIG-002, #2421).
 *
 * The programme needs a place to say, table by table, whether a row belongs to a workspace or to the
 * whole install, because a table with no decision is a table whose reads cannot be scoped and nobody
 * has said so. A family lands with its decisions recorded here, and
 * `packages/db/tests/tenancy-decisions.test.ts` fails when a table in a landed family has none, when
 * a decision names a table that no longer exists, when a `workspace` decision's table carries no
 * `workspace_id`, or when a `global` decision's table carries one.
 *
 * `global` needs a reason in words, not a flag: "the install owns this row" is a claim about who may
 * read it, and the next reader has to be able to judge it.
 */

export type TenancyDecision =
  /** The row belongs to one workspace; the table carries `workspace_id`. */
  | { readonly owns: 'workspace' }
  /** The row belongs to the whole install, and the reason says why that is right. */
  | { readonly owns: 'global'; readonly reason: string }

/**
 * The content family. Most of these tables hold the learner's own material, so their rows belong to
 * the workspace that owns them. Three do not: an image, a saved query and a deck preset are things
 * the install offers rather than things a workspace owns, and each says why below. Their tables carry
 * the nullable `workspace_id` column because the family was given one column at a time, but no writer
 * fills it, and the check fails if one ever starts to.
 */
/**
 * The curriculum family (#7074). Every table here belongs to a workspace, including the four levels
 * of the tree and the rows that hang off them: a course is taught inside one workspace, and its
 * units, lessons, skills, mastery, exams, certificates and question banks are that course's. Nothing
 * in this family is the install's own offering the way a deck preset or an image is, so there is no
 * `global` decision below - a row with no workspace is a row from before the expand step, and the
 * backfill in 768 gives it one wherever the install can say whose it is.
 */
export const CURRICULUM_TENANCY_DECISIONS: Readonly<Record<string, TenancyDecision>> = {
  tracks: { owns: 'workspace' },
  courses: { owns: 'workspace' },
  course_teaching_adaptations: { owns: 'workspace' },
  units: { owns: 'workspace' },
  lessons: { owns: 'workspace' },
  skills: { owns: 'workspace' },
  skill_edges: { owns: 'workspace' },
  mastery: { owns: 'workspace' },
  exam_dates: { owns: 'workspace' },
  exam_date_reminder_settings: { owns: 'workspace' },
  exam_date_reminders: { owns: 'workspace' },
  lesson_progress: { owns: 'workspace' },
  course_project_stages: { owns: 'workspace' },
  course_exam_attempts: { owns: 'workspace' },
  question_banks: { owns: 'workspace' },
  question_bank_items: { owns: 'workspace' },
  question_bank_versions: { owns: 'workspace' },
  course_question_bank_pins: { owns: 'workspace' },
  certificates: { owns: 'workspace' },
  course_certificate_validity: { owns: 'workspace' },
  certificate_history: { owns: 'workspace' },
  projects: { owns: 'workspace' },
}

export const TENANCY_DECISIONS: Readonly<Record<string, TenancyDecision>> = {
  notes: { owns: 'workspace' },
  note_links: { owns: 'workspace' },
  note_bullets: { owns: 'workspace' },
  decks: { owns: 'workspace' },
  saved_selections: {
    owns: 'global',
    reason:
      'A saved query is a filter over the install, not a row of content; it names nothing a workspace owns.',
  },
  deck_settings_undos: { owns: 'workspace' },
  deck_presets: {
    owns: 'global',
    reason:
      'A preset is a set of deck options offered to every workspace; it owns no cards and no deck.',
  },
  card_content_versions: { owns: 'workspace' },
  cards: { owns: 'workspace' },
  card_replace_undos: { owns: 'workspace' },
  revlog: { owns: 'workspace' },
  revlog_undos: { owns: 'workspace' },
  images: {
    owns: 'global',
    reason:
      'The image registry stores bytes referenced by cards in any workspace; the card carries the ownership, not the file.',
  },
  ...CURRICULUM_TENANCY_DECISIONS,
}

/**
 * The schema files whose whole family has landed. A file is added here in the change that decides
 * every table in it, so the check closes one family at a time instead of failing on the 474 tables
 * that have not been decided yet.
 */
export const LANDED_FAMILIES: readonly string[] = ['01-content.ts', '04-curriculum.ts']

/**
 * Tables that have no decision yet, and the family that has to make it.
 *
 * These appear in `withoutWorkspace` below because that number is measured from the schema, not from
 * this file. That is a statement about a column, not a ruling: a table in the count is not a table
 * anybody decided. Each entry names the family whose landing owes the decision, so the next reader
 * sees an open question rather than a settled one, and the check fails if a pending table gains a
 * `workspace_id`, or gets a decision without being removed from here.
 */
export const PENDING_DECISIONS: Readonly<
  Record<string, { readonly family: string; readonly note: string }>
> = {
  priming_sessions: {
    family: '09-physiology.ts',
    note: 'One finished paced-breathing session: device-synced, per person, and with no workspace_id. The physiology family has not landed; when it does the decision belongs there, and "global" may be the wrong answer because the row belongs to one person.',
  },
}

/**
 * The counts the check holds the tree to, and the numbers the programme reports in public.
 *
 * Measured 2026-12-08 by the check's own scan (`schemaTables()` in
 * `packages/db/tests/tenancy-decisions.test.ts`, every `export const X = table(` definition and
 * `workspaceId` in its body). They were 624/153/471 and the tree had moved under them, so the check
 * was red on main and gated nothing: a count nobody re-measures is a gate that only looks shut.
 */
export const TENANCY_COUNTS = {
  tables: 625,
  withWorkspace: 224,
  withoutWorkspace: 401,
} as const
