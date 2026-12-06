/** Split from schema.ts — // ─── Enforcement actions and appeals (lane L9, migration 147) ─────────────── */

import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

// ─── Enforcement actions and appeals (lane L9, migration 147) ───────────────

/** One enforcement action with the expiry stated at the time, and one appeal per action (SOC-505). */
export const enforcementActions = table(
  'enforcement_actions',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id').notNull(),
    target: text('target').notNull(),
    kind: text('kind').$type<'warn' | 'mute' | 'suspend' | 'remove_content'>().notNull(),
    reason: text('reason').notNull(),
    appliedBy: text('applied_by').notNull(),
    expiresAt: integer('expires_at'),
    appealState: text('appeal_state')
      .$type<'none' | 'open' | 'upheld' | 'overturned'>()
      .notNull()
      .default('none'),
    appealBody: text('appeal_body'),
    appealDecidedBy: text('appeal_decided_by'),
    appealDecision: text('appeal_decision'),
    liftedAt: integer('lifted_at'),
    liftedBy: text('lifted_by'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('enforcement_target_idx').on(t.guildId, t.target, t.kind),
    index('enforcement_appeal_idx').on(t.guildId, t.appealState),
  ],
)
export type EnforcementActionRow = typeof enforcementActions.$inferSelect
