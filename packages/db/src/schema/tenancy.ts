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
export const TENANCY_DECISIONS: Readonly<Record<string, TenancyDecision>> = {
  notes: { owns: 'workspace' },
  note_links: { owns: 'workspace' },
  note_bullets: { owns: 'workspace' },
  decks: { owns: 'workspace' },
  saved_selections: {
    owns: 'global',
    reason: 'A saved query is a filter over the install, not a row of content; it names nothing a workspace owns.',
  },
  deck_settings_undos: { owns: 'workspace' },
  deck_presets: {
    owns: 'global',
    reason: 'A preset is a set of deck options offered to every workspace; it owns no cards and no deck.',
  },
  card_content_versions: { owns: 'workspace' },
  cards: { owns: 'workspace' },
  card_replace_undos: { owns: 'workspace' },
  revlog: { owns: 'workspace' },
  revlog_undos: { owns: 'workspace' },
  images: {
    owns: 'global',
    reason: 'The image registry stores bytes referenced by cards in any workspace; the card carries the ownership, not the file.',
  },
}

/**
 * The schema files whose whole family has landed. A file is added here in the change that decides
 * every table in it, so the check closes one family at a time instead of failing on the 474 tables
 * that have not been decided yet.
 */
export const LANDED_FAMILIES: readonly string[] = ['01-content.ts']

/** The counts the check holds the tree to, and the numbers the programme reports in public. */
export const TENANCY_COUNTS = {
  tables: 621,
  withWorkspace: 147,
  withoutWorkspace: 474,
} as const
