/**
 * A repository failure that names its cause, instead of one a route has to read off the sentence.
 *
 * The repos in `packages/db` are host-agnostic and have no status to give, which is right: a status is
 * the route's decision. What they can carry is a code. A route that has to answer "was that row
 * absent, or did the database close underneath me?" cannot answer it from prose - and the interim that
 * tried, `KnownCause` in `apps/server/src/routes/repo-error.ts`, matches substrings like `'not found'`
 * and `'needs'`, which is a claim about English rather than about the repo's state (#6601).
 *
 * So a repo that knows its cause throws one of these, with a stable code, and the route maps the code.
 * A repo that does not know keeps throwing a plain `Error`, and the route layer still answers 500 and
 * logs it - which is the property #6599 established and this must not weaken.
 *
 * The code is an identifier, never a status: `league_not_found`, not `404`. `REPO_ERROR_STATUS` is the
 * one table that decides what a code answers with, so two routes cannot give the same cause two
 * statuses.
 */
export class RepoError extends Error {
  /** Stable machine code for the cause, e.g. `league_not_found`. Never a status. */
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'RepoError'
    this.code = code
  }
}

/** Throw a {@link RepoError}. Kept beside the class so a call site reads as one line. */
export function repoError(code: string, message: string): never {
  throw new RepoError(code, message)
}

/** The one place a repo code becomes an HTTP status. */
export const REPO_ERROR_STATUS: Readonly<Record<string, number>> = {
  // A row the caller named is genuinely absent.
  league_not_found: 404,
  duel_not_found: 404,
  tournament_not_found: 404,
  player_not_found: 404,
  session_not_found: 404,
  commitment_not_found: 404,
  // The request conflicts with the state the repo found.
  league_conflict: 409,
  duel_not_complete: 409,
  duel_complete: 409,
  duel_conflict: 409,
  tournament_complete: 409,
  tournament_conflict: 409,
  session_in_progress: 409,
  // A user action the session's own state refuses: nothing open, an exit already pending, a cooldown
  // still running. These answered 500 until #7908 - the mirror of #6599, the caller's mistake read as
  // an incident.
  session_not_active: 409,
  session_exit_pending: 409,
  session_exit_cooldown: 409,
  // The request's own values were refused.
  invalid_duel: 400,
  invalid_deck: 400,
  invalid_tournament: 400,
  session_invalid_state: 400,
  // The page family: `PageError` in `@learning-hub/core/pages` has taken a code since long before
  // #6601, and none of them was mapped anywhere, so every page refusal answered 500 while the page
  // routes worked around it by hand in `pageAction` (#7941). These names are unprefixed - `not_found`,
  // `locked` - so a later family must not reuse one of them for a different cause.
  //
  // Every status here is the one `pageAction` already answered with: 404 for absent, 409 for locked,
  // 400 for everything else. The conflict codes are 400 rather than 409 because that is what the
  // page surface has always answered and its copy is keyed to the code, not the status
  // (`workspace-limit-refusal.test.ts` builds from a 400). Whether a duplicate title should be a 409
  // is a separate decision about that surface, not something this table should change on its own.
  // `slug_exhausted` is absent on purpose: retry exhaustion is a fault, and a 4xx would blame the
  // caller for it.
  not_found: 404,
  workspace_unavailable: 404,
  locked: 409,
  already_exists: 400,
  duplicate_id: 400,
  duplicate_operation: 400,
  already_undone: 400,
  workspace_protected: 400,
  read_only_snapshot: 400,
  stale_link: 400,
  stale_mention: 400,
  stale_time: 400,
  invalid_restore: 400,
  edited_after_import: 400,
  workspace_limit: 400,
  cycle: 400,
  depth_limit: 400,
  bad_target: 400,
  immutable_field: 400,
  confirmation_mismatch: 400,
  invalid_canvas: 400,
  invalid_date: 400,
  invalid_deletion: 400,
  invalid_icon: 400,
  invalid_id: 400,
  invalid_index: 400,
  invalid_kind: 400,
  invalid_lock: 400,
  invalid_metadata: 400,
  invalid_name: 400,
  invalid_period: 400,
  invalid_position: 400,
  invalid_property: 400,
  invalid_query: 400,
  invalid_tag: 400,
  invalid_template: 400,
  invalid_time: 400,
  invalid_title: 400,
  invalid_week_start: 400,
  file_too_large: 400,
  // The tasks family (#6601): every throw in `repos/tasks.ts` was a refusal of the caller's own
  // request - a row that is absent, a name that is empty, a tag that is taken - and every one of
  // them answered 500. The codes name the row the caller asked for and the value the repo refused.
  // A conflict with the row that is there answers 409, which is what a person can act on; this is
  // the first family where the surface had no earlier answer to preserve, because these were 500s.
  task_row_not_found: 404,
  task_not_found: 404,
  task_counter_not_found: 404,
  task_tag_exists: 409,
  task_counter_underflow: 409,
  task_tag_unknown: 400,
  task_tag_invalid: 400,
  task_project_invalid: 400,
  task_section_invalid: 400,
  task_attachment_invalid: 400,
  task_view_invalid: 400,
  task_counter_invalid: 400,
  task_day_invalid: 400,
  task_rating_invalid: 400,
  // Both HistoryError and AdminExportError mean a limit by it, and both answer 409.
  pin_limit: 409,
  // The coded classes the web boundary meets next (#6601). Each block is the answer the handler
  // that already maps that class gives today - `sites/guard.ts` for SiteError, the history route for
  // HistoryError, `l7-errors.ts` for the L7 family, `mindmaps/[id]/cards/route.ts` for the import
  // errors - copied rather than invented, so the boundary and the hand maps agree.
  //
  // Left out on purpose, because two classes disagree about what the code means and a flat table
  // cannot hold both: `invalid` is 422 in the site guard and 400 in the template store's map, so it
  // stays per-domain until one meaning wins. `cycle` is already above as PageError's 400; the site
  // guard answers 422 for its own `cycle` and still does, because the guard runs first - the table's
  // answer is only reached by a site route that skips the guard.
  page_missing: 404,
  not_published: 409,
  already_published: 409,
  conflict: 409,
  nav_cycle: 409,
  nav_depth: 409,
  redirect_loop: 409,
  limit: 409,
  not_editor: 403,
  query_short: 400,
  confirm_required: 409,
  unreadable: 409,
  unrepairable: 409,
  invalid_name: 400,
  invalid_version: 400,
  endpoint_missing: 404,
  delivery_missing: 404,
  endpoint_limit: 409,
  payload_trimmed: 409,
  seal_bad: 422,
  event_excluded: 422,
  event_unknown: 422,
  events_empty: 422,
  threshold_invalid: 422,
  url_invalid: 422,
  url_self: 422,
  key_limit: 409,
  key_expiry: 422,
  key_label: 422,
  key_session_required: 422,
  not_owner: 403,
  expired: 410,
  over_storage_cap: 422,
  password_required: 422,
  password_too_short: 422,
  range_incomplete: 422,
  range_invalid: 422,
  range_too_long: 422,
  schedule_invalid: 422,
  wrong_password: 422,
  mindmap_not_found: 404,
  deck_not_found: 404,
  invalid_mindmap: 422,
  // Batch two of the coded families (#6601). The database refusals follow `databaseAction` in
  // `apps/web/src/server/handlers/databases/route.ts`: `locked` is a conflict, `not_found` is absent,
  // and every other code it names is the caller's value. `exists` is left out for the same reason
  // `invalid` is: `TemplateStoreError` answers 409 for it and a block operation answers 400.
  bad_checkbox: 400,
  bad_date: 400,
  bad_notion: 400,
  bad_number: 400,
  bad_xlsx: 400,
  button_blocked: 400,
  computed_property: 400,
  confirmation_required: 400,
  duplicate_value: 400,
  duplicate_values: 400,
  formula_cycle: 400,
  invalid_config: 400,
  invalid_counter: 400,
  invalid_filter: 400,
  invalid_formula: 400,
  invalid_operator: 400,
  invalid_property: 400,
  invalid_relation: 400,
  invalid_rollup: 400,
  invalid_sort: 400,
  invalid_template: 400,
  invalid_value: 400,
  property_config: 400,
  required_missing: 400,
  rule_too_large: 400,
  rule_violation: 400,
  too_long: 400,
  unknown_option_policy: 400,
  unknown_type: 400,
  unsafe_url: 400,
  // A task domain refusal is the caller's transition, and both the web helper and the server route
  // answer it 400 with its code.
  'estimate-nonpositive': 400,
  'project-archived': 400,
  'subtask-attached': 400,
  'subtask-depth': 400,
  'subtask-self': 400,
  'wontdo-cannot-complete': 400,
  // Template store and updates: a missing release is absent, a bad version or a missing note is the
  // caller's value.
  'not-found': 404,
  'bad-version': 400,
  'bad-status': 400,
  'note-required': 400,
  // Block operations: a locked page is a conflict, everything else is the caller's operation.
  'nest-denied': 400,
  'too-deep': 400,
  'unknown-type': 400,
  'wrong-page': 400,
  // The page-level caps are the caller's request being too big, not a conflict.
  'page-full': 400,
  'props-too-large': 400,
  'text-too-long': 400,
  // The graph presets name their refusal in `problem`, not `code` (#6601). Absent, forbidden,
  // taken and capped are the four answers a person acts on; the rest is their own input.
  'bad-name': 400,
  'bad-filter': 400,
  'bad-groups': 400,
  'bad-depth': 400,
  'bad-direction': 400,
  'preset-cap': 409,
  'name-taken': 409,
  forbidden: 403,
}

/** The status a code answers with, or null when the code is not one a route may map. */
export function repoErrorStatus(code: string): number | null {
  return REPO_ERROR_STATUS[code] ?? null
}
