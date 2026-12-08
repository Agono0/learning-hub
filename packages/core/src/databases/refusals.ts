/**
 * The catalog keys for the database refusals that are written for the person, not for whoever is
 * reading a log.
 *
 * A `DatabaseError` message is English prose written in core: the API returns it, a log prints it,
 * and a view that shows it shows English to an Arabic reader. A refusal that is meant to be read
 * therefore carries a catalog key beside its message (`DatabaseError.messageKey`), and the view
 * resolves the key in the reader's language before it falls back to the message
 * (`apps/web/src/lib/database-refusal.ts`, #3391).
 *
 * One entry today. The rest of the refusals in `./properties.ts` are the same defect and are the
 * follow-up: each needs its own key and its own Arabic wording, which is a catalog decision of its
 * own and not part of this change.
 */
export const DATABASE_REFUSAL_KEYS = {
  /** A date value whose `end` is earlier than its `start`. */
  dateRangeEndsBeforeStart: 'database.refusal.dateRangeEndsBeforeStart',
} as const
