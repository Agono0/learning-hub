/**
 * 105, automation messages (lane L7, spec 14.5 send_notification action).
 *
 * One row per `send_notification` step a rule ran: an in-app message to the rule's owner,
 * shown on the automations Overview until they dismiss it. Additive, device-local, idempotent.
 */
import type { Migration } from './runner'

export const automationMessagesMigration: Migration = {
  id: 105,
  name: 'automation-messages',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "automation_messages" (
      "id" TEXT PRIMARY KEY,
      "rule_id" TEXT NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "owner_id" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "body" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL,
      "dismissed_at" INTEGER
    );`)
    ctx.createIndex('automation_messages_owner_idx', 'automation_messages', [
      'owner_id',
      'dismissed_at',
    ])
    ctx.createIndex('automation_messages_rule_idx', 'automation_messages', [
      'rule_id',
      'created_at',
    ])
  },
}
