/**
 * 223, automation rule template provenance (lane L7, spec 14.14 AUA-003 rule 8).
 *
 * A rule created from a template records which template and which version made it, for
 * explanation only: a newer template never rewrites an existing rule, and the rule edits,
 * pauses and deletes like any authored one. Additive, device-local, idempotent.
 */
import type { Migration } from './runner'

export const automationRuleTemplateMigration: Migration = {
  id: 223,
  name: 'automation-rule-template',
  up(ctx) {
    ctx.addColumn('automation_rules', 'template_id', 'TEXT')
    ctx.addColumn('automation_rules', 'template_version', 'INTEGER')
  },
}
