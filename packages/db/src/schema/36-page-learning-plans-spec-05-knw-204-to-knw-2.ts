/** Split from schema.ts — // ─── Page learning plans (spec 05 KNW-204 to KNW-206, migrations 084-085) ─── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

// ─── Page learning plans (spec 05 KNW-204 to KNW-206, migrations 084-085) ───

/** One plan per target page, holding the accepted learning path steps and its lock. */
export const pageLearningPlans = table(
  'page_learning_plans',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    targetPageId: text('target_page_id').notNull(),
    locked: integer('locked', { mode: 'boolean' }).notNull().default(false),
    lockReason: text('lock_reason'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [uniqueIndex('page_learning_plans_target_idx').on(t.workspaceId, t.targetPageId)],
)
export type PageLearningPlanRow = typeof pageLearningPlans.$inferSelect

/** One step of a page learning plan: a concept at a position, unique per plan. */
export const pageLearningPlanItems = table(
  'page_learning_plan_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    planId: text('plan_id')
      .notNull()
      .references(() => pageLearningPlans.id, { onDelete: 'cascade' }),
    conceptId: text('concept_id').notNull(),
    position: integer('position').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('page_learning_plan_items_unique_idx').on(t.planId, t.conceptId)],
)
export type PageLearningPlanItemRow = typeof pageLearningPlanItems.$inferSelect

/** Page slugs and the redirects a rename leaves behind (spec 04, migration 086). */
export const pageSlugs = table(
  'page_slugs',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    slug: text('slug').notNull(),
    createdAt: integer('created_at').notNull(),
    retiredAt: integer('retired_at'),
  },
  (t) => [
    uniqueIndex('page_slugs_workspace_slug_idx').on(t.workspaceId, t.slug),
    index('page_slugs_page_idx').on(t.pageId),
  ],
)
export type PageSlugRow = typeof pageSlugs.$inferSelect

/** One change a page went through (spec 04, migration 087). */
export const pageAuditLog = table(
  'page_audit_log',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    actorId: text('actor_id').notNull().default('local'),
    action: text('action').notNull(),
    detail: text('detail'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('page_audit_log_page_idx').on(t.pageId, t.createdAt),
    index('page_audit_log_workspace_idx').on(t.workspaceId, t.createdAt),
  ],
)
export type PageAuditLogRow = typeof pageAuditLog.$inferSelect

/** A link's type and context line (spec 05, migration 098), kept apart from the rebuildable index. */
export const pageLinkAnnotations = table(
  'page_link_annotations',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    sourceBlockId: text('source_block_id').notNull(),
    occurrence: integer('occurrence').notNull(),
    targetPageId: text('target_page_id'),
    type: text('type').notNull().default('related'),
    context: text('context'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('page_link_annotations_link_idx').on(t.pageId, t.sourceBlockId, t.occurrence),
    index('page_link_annotations_workspace_idx').on(t.workspaceId),
    index('page_link_annotations_target_idx').on(t.targetPageId),
  ],
)
export type PageLinkAnnotationRow = typeof pageLinkAnnotations.$inferSelect

/** One backup schedule per workspace (spec 04, migration 099). */
export const backupSchedules = table('backup_schedules', {
  workspaceId: text('workspace_id').primaryKey(),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(false),
  frequency: text('frequency').notNull().default('weekly'),
  hour: integer('hour').notNull().default(3),
  keep: integer('keep').notNull().default(7),
  destination: text('destination').notNull().default(''),
  lastRunAt: integer('last_run_at'),
  nextRunAt: integer('next_run_at'),
  lastBytes: integer('last_bytes'),
  lastVerify: text('last_verify'),
  snoozedUntil: integer('snoozed_until'),
  restoredAt: integer('restored_at'),
  updatedAt: integer('updated_at').notNull(),
})
export type BackupScheduleRow = typeof backupSchedules.$inferSelect

/** Saved page templates (spec 04 PGS-006): a body with variables, per workspace unless built in. */
export const pageTemplates = table(
  'page_templates',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    title: text('title').notNull(),
    category: text('category').notNull().default('general'),
    body: text('body').notNull(),
    variables: text('variables', { mode: 'json' })
      .$type<
        { name: string; type: string; default?: string; prompt?: string; required?: boolean }[]
      >()
      .notNull(),
    version: integer('version').notNull().default(1),
    builtIn: integer('built_in', { mode: 'boolean' }).notNull().default(false),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('page_templates_workspace_idx').on(t.workspaceId, t.createdAt)],
)
export type PageTemplateRow = typeof pageTemplates.$inferSelect
/**
 * Previous bodies of a saved page template (spec 04 PGS-264). Saving an edit stores the body it
 * replaced here, keyed by the version that body had, and the row is pruned after 30 days. The live
 * template row is always the newest version, so this table only holds history.
 */
export const pageTemplateVersions = table(
  'page_template_versions',
  {
    templateId: text('template_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    version: integer('version').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    variables: text('variables', { mode: 'json' })
      .$type<
        { name: string; type: string; default?: string; prompt?: string; required?: boolean }[]
      >()
      .notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.templateId, t.version] }),
    index('page_template_versions_workspace_idx').on(t.workspaceId, t.createdAt),
  ],
)
export type PageTemplateVersionRow = typeof pageTemplateVersions.$inferSelect
/** Favorites (spec 04 PGS-089, PGS-270, migration 284): pages an actor pinned, in their order. */
export const navPins = table(
  'nav_pins',
  {
    workspaceId: text('workspace_id').notNull(),
    actorId: text('actor_id').notNull(),
    pageId: text('page_id').notNull(),
    position: integer('position').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.actorId, t.pageId] }),
    index('nav_pins_actor_idx').on(t.workspaceId, t.actorId, t.position),
  ],
)
export type NavPinRow = typeof navPins.$inferSelect
/** The last template applied to a page, for tracing a bad apply (spec 04 PGS-262, migration 285). */
export const pageTemplateApplications = table('page_template_applications', {
  pageId: text('page_id').primaryKey(),
  workspaceId: text('workspace_id').notNull(),
  templateId: text('template_id').notNull(),
  templateVersion: integer('template_version').notNull(),
  mode: text('mode').$type<'insert' | 'replace'>().notNull(),
  appliedAt: integer('applied_at').notNull(),
})
export type PageTemplateApplicationRow = typeof pageTemplateApplications.$inferSelect
