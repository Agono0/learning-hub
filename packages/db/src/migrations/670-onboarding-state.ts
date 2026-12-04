import type { Migration } from './runner'

/**
 * Onboarding state (section 6 slice S6-J: LIB-2 and ONB-1).
 *
 * Two additive changes, both state a screen needs and nothing in the tree held:
 *
 *   workspace_members.onboarded_at  when this member's first entry into this workspace was shown.
 *                                   COL-151 rule 9 asks for it per member per workspace, so a second
 *                                   device does not replay onboarding; a null value means "never
 *                                   entered", which is different from "entered and dismissed".
 *   onboarding_tips                 one row per account per tip: how often it was shown, when it was
 *                                   last shown, and whether it was silenced. The tip rules
 *                                   (`packages/core/src/onboarding-tips/tips.ts`) say a tip can be
 *                                   replayed, reset and silenced (spec 13.1328, 13.1339), and a
 *                                   dismissal has to outlive a reload, so it needs a row. It is keyed
 *                                   by the account, not the workspace, because COL-151 rule 10 says a
 *                                   person who joins twenty workspaces sees the checklist once.
 * Number 670, reserved for section 6 slice S6-J. Additive and idempotent: a fresh database already
 * has all three from `schema.ts` through the runtime DDL, so every statement is guarded.
 */
export const onboardingStateMigration: Migration = {
  id: 670,
  name: 'onboarding-state',
  up(ctx) {
    ctx.addColumn('workspace_members', 'onboarded_at', 'TEXT')

    if (!ctx.hasTable('onboarding_tips')) {
      ctx.raw.exec(
        `CREATE TABLE onboarding_tips (
           owner_id TEXT NOT NULL,
           tip_id TEXT NOT NULL,
           seen_count INTEGER NOT NULL DEFAULT 0,
           last_seen_at TEXT,
           silenced_at TEXT,
           updated_at TEXT NOT NULL,
           PRIMARY KEY (owner_id, tip_id)
         )`,
      )
    }
  },
}
