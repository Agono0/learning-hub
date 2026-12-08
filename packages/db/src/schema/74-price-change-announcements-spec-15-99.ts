import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

/**
 * Price change announcements (PCN-001 and PCN-002, spec 15.99, migration 802).
 *
 * An announcement is a record of a decision: this plan goes from this amount to that amount, announced
 * on this day, with this much notice, and here is where to cancel. It states its own before and after
 * and never looks a price up, which is what keeps it out of PLN-005's way - that rule refuses a price
 * book, a place to look a price up, not a notice that carries the two numbers it compares.
 *
 * The rule holds by shape, not by discipline, which is why this table has:
 *
 * - **No unique index on the plan**, and no `current` flag. A unique-per-plan constraint would make the
 *   newest announcement answerable as a lookup - "what does this plan cost" would return the last
 *   announcement's `new_minor` - and the first person who needed a price would use it. Several
 *   announcements per plan are the normal case, so the index is a plain one, for the list.
 * - **No current price, no price book, no plan catalogue.** A reader that wants to know what a plan
 *   costs must find nothing here.
 * - **No stored `effective_from`.** It is the announcement instant plus the notice days the row states,
 *   so storing it would be a second answer that drifts the moment either moves.
 * - **No stored first affected renewal.** That is the subscription's next renewal at or after the
 *   effective instant, read when it is asked, because a renewal that happens moves it.
 *
 * `cancel_url` is nullable so a notice that cannot name one is recorded as it is and reported missing
 * by the module's own completeness check, rather than being refused at the door.
 */
export const priceChangeAnnouncements = table(
  'price_change_announcements',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    /** The plan id the change is about. Not unique: a plan can be announced more than once. */
    plan: text('plan').notNull(),
    oldMinor: integer('old_minor').notNull(),
    newMinor: integer('new_minor').notNull(),
    currency: text('currency').notNull(),
    announcedAt: text('announced_at').notNull(),
    /** The notice given, in days: the module's default unless the announcement states its own. */
    noticeDays: integer('notice_days').notNull(),
    /** Where the subscriber cancels, if the announcement names one. */
    cancelUrl: text('cancel_url'),
    announcedBy: text('announced_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('price_change_announcements_plan_idx').on(t.workspaceId, t.plan, t.announcedAt)],
)
