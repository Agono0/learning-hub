/** Split from schema.ts — // ─── Workspace tenancy and admin (bundle 9 slice 9g, spec 15.4/15.12/15.14) ── */

import { sql } from 'drizzle-orm'
import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

// ─── Workspace tenancy and admin (bundle 9 slice 9g, spec 15.4/15.12/15.14) ──
//
// The tenant registry and everything the admin surface needs. Every table is
// workspace-keyed from birth; adding a workspace id to the pre-existing
// content tables is the MIG-002 expand/backfill/contract programme and a
// slice of its own. Device-local until hosted semantics exist (sync.ts
// SKIP_TABLES): membership mirrored from another device would double-seat a
// person or resurrect a revoked invite.

/**
 * The tenant registry (WCR-001). `page_workspaces` (bundle 2b) stays the
 * pages bundle's tree-scoping table; this is the tenant of record the admin
 * surface, plans and invites key on. Reconciling the two is follow-up work
 * owned by the pages bundle.
 */
export const workspaces = table(
  'workspaces',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    /** Public URL-facing name; unique across the service (WCR-002 rule 2). */
    slug: text('slug').notNull(),
    /** The one region this workspace's content lives in (PRM-220). Fixed at creation. */
    region: text('region').notNull().default('us'),
    /** Plan at creation is always free (WCR-001 rule 2); upgrades go through billing. */
    planId: text('plan_id').notNull().default('free'),
    createdBy: text('created_by').notNull(),
    /** The defaults snapshot the workspace was created with (WCR-003 rule 8). */
    createdWith: text('created_with', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    slugChangeCount: integer('slug_change_count').notNull().default(0),
    /** PRM-106 rule 1: proposed seat caps (`proposal`, no vendor number adopted). */
    memberLimit: integer('member_limit').notNull().default(5),
    guestLimit: integer('guest_limit').notNull().default(5),
    /** 'active' | 'held-for-support' (ADX-004 rule 5) | 'read-only-deleting' (ADX-006 rule 2). */
    state: text('state')
      .$type<'active' | 'held-for-support' | 'read-only-deleting'>()
      .notNull()
      .default('active'),
    /**
     * Bumped by every write that changes a role (PRM-102 rule 2). Cached effective roles carry the
     * revision they were read at, so one bump makes every entry in the workspace stale at once.
     */
    accessRevision: integer('access_revision').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [uniqueIndex('workspaces_slug_idx').on(t.slug)],
)

/** Old slugs that still redirect (WCR-002 rule 6); a slug is not reused while its redirect lives (rule 8). */
export const workspaceSlugRedirects = table(
  'workspace_slug_redirects',
  {
    oldSlug: text('old_slug').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    until: text('until').notNull(),
  },
  (t) => [index('workspace_slug_redirects_ws_idx').on(t.workspaceId)],
)

/** Members (ADX-001). `email` is the member's address; no presence, only a last-activity DATE (rule 2). */
export const workspaceMembers = table(
  'workspace_members',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    email: text('email').notNull(),
    displayName: text('display_name').notNull(),
    /** Built-in role name or the id of a row in workspace_roles (ADX-002). */
    role: text('role').notNull(),
    /**
     * 'active' | 'invited' | 'suspended' | 'deleted' (ADX-001 rule 1, extended by
     * PRM-108). A row is never hard-deleted: 'deleted' keeps the history and the
     * id a re-invite reuses.
     */
    state: text('state')
      .$type<'active' | 'invited' | 'suspended' | 'deleted'>()
      .notNull()
      .default('active'),
    /**
     * PRM-101 rule 2: the workspace-unique handle, stored lowercase so the plain
     * unique index below IS the case-insensitive uniqueness rule.
     */
    handle: text('handle'),
    /** PRM-101 rule 1: when the address was verified; null until then. */
    emailVerifiedAt: text('email_verified_at'),
    /**
     * PRM-108 and DAC-001: set when the principal is suspended or deleted; `state` says which.
     * One column for both, because a member is either active or deactivated, never both.
     */
    deactivatedAt: text('deactivated_at'),
    lastActivityDate: text('last_activity_date'),
    joinedAt: text('joined_at'),
    /**
     * COL-151 rule 9: when this member's first entry into this workspace was shown, so a second
     * device does not replay onboarding. Null means "never entered", which is different from
     * "entered and dismissed"; the rules are in `core/src/workspace-onboarding`.
     */
    onboardedAt: text('onboarded_at'),
    invitedBy: text('invited_by'),
    removedAt: text('removed_at'),
    /** 'transfer' | 'archive' | 'delete' once removed (ADX-003). */
    removalBranch: text('removal_branch'),
    /** Set while the member is deactivated (DAC-001): state is 'suspended' and these say why and by whom. */
    deactivatedBy: text('deactivated_by'),
    deactivationReason: text('deactivation_reason'),

    /**
     * MXP-001 (spec 15.107): the day this member's access lapses on its own, `YYYY-MM-DD` in the
     * workspace's timezone. Null means access does not end by date. The rules live in
     * `core/src/workspace/membership-end-date.ts`; this column only remembers the date.
     */
    endsAt: text('ends_at'),
    /**
     * The account actor this member row may be assumed by. NULL means no session can act as the
     * row (identity lane, migration 431).
     */
    actorId: text('actor_id'),
    /**
     * Epoch ms of the last write to this row (spec 11 PRM-102 rule 1, migration 495). A cached
     * effective role carries it and misses when it moves, so a role change is never served from a
     * remembered answer. Zero on rows written before the column existed.
     */
    updatedAt: integer('updated_at').notNull().default(0),
  },
  (t) => [
    uniqueIndex('workspace_members_ws_email_idx').on(t.workspaceId, t.email),
    index('workspace_members_ws_idx').on(t.workspaceId),
    // PRM-101 rule 2. SQLite treats NULLs as distinct, so members without a
    // handle yet never collide on this index.
    uniqueIndex('workspace_members_ws_handle_idx').on(t.workspaceId, t.handle),
    index('workspace_members_actor_idx').on(t.workspaceId, t.actorId),
  ],
)

/** Custom roles: a copy of a built-in with capabilities removed, never added (ADX-002 rule 2). */
export const workspaceRoles = table(
  'workspace_roles',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    name: text('name').notNull(),
    baseRole: text('base_role').notNull(),
    capabilities: text('capabilities', { mode: 'json' }).$type<string[]>().notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('workspace_roles_ws_name_idx').on(t.workspaceId, t.name)],
)

/**
 * Invites (INV-001). Only the token HASH is stored: the token appears in no
 * log, referrer or analytics event (rule 8) and the email link is the only
 * copy.
 */
export const workspaceInvites = table(
  'workspace_invites',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    email: text('email').notNull(),
    role: text('role').notNull(),
    tokenHash: text('token_hash').notNull(),
    invitedBy: text('invited_by').notNull(),
    expiresAt: text('expires_at').notNull(),
    acceptedAt: text('accepted_at'),
    /** The invite's own address once accepted (server-written). Older rows hold whatever the client sent. */
    acceptedBy: text('accepted_by'),
    /** The verified account that accepted (#3934). NULL when the seat has no account, or was not resolved. */
    acceptedByActorId: text('accepted_by_actor_id'),
    /** The `workspace_members.id` the acceptance created or restored. */
    acceptedMemberId: text('accepted_member_id'),
    /**
     * Where `accepted_by` came from: 'verified' (an acceptance that compared the caller's own
     * address), 'token' (the seat was claimed by whoever held the link - a session carries no
     * address to verify, #7820), 'backfilled' or 'unresolved'. NULL on an invite nobody accepted.
     */
    acceptedBySource: text('accepted_by_source').$type<
      'verified' | 'token' | 'backfilled' | 'unresolved'
    >(),
    revokedAt: text('revoked_at'),
    resendCount: integer('resend_count').notNull().default(0),
    lastSentAt: text('last_sent_at'),
    /** PRM-024 rule 3: set once the invite's only +7 day extension is used. */
    extendedAt: text('extended_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('workspace_invites_token_idx').on(t.tokenHash),
    index('workspace_invites_ws_email_idx').on(t.workspaceId, t.email),
  ],
)

/**
 * Invite creation rate counters (PRM-025 rule 4): attempts, not successes
 * (rule 2), counted in the database so a restart never resets them. One row
 * per scope and window; `scope` is 'principal_hour' or 'workspace_day'.
 */
export const inviteRateCounters = table(
  'invite_rate_counters',
  {
    scope: text('scope').notNull(),
    scopeId: text('scope_id').notNull(),
    windowStart: text('window_start').notNull(),
    count: integer('count').notNull().default(0),
  },
  (t) => [uniqueIndex('invite_rate_counters_pk').on(t.scope, t.scopeId, t.windowStart)],
)

/** Typed workspace settings (ADX-005); one row per changed key, defaults live in the core registry. */
export const workspaceSettings = table(
  'workspace_settings',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    key: text('key').notNull(),
    value: text('value', { mode: 'json' }).$type<unknown>().notNull(),
    updatedAt: text('updated_at').notNull(),
    updatedBy: text('updated_by').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.key] })],
)

/** Join domains (INV-004); the switch is off until the domain verifies (rule 2). */
export const workspaceDomains = table(
  'workspace_domains',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    domain: text('domain').notNull(),
    verifiedAt: text('verified_at'),
    method: text('method'),
    verificationOk: integer('verification_ok', { mode: 'boolean' }).notNull().default(false),
    defaultRole: text('default_role'),
    joinEnabled: integer('join_enabled', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('workspace_domains_ws_domain_idx').on(t.workspaceId, t.domain)],
)

/** Scheduled workspace deletes (ADX-006); the record keeps ids and dates, no content (rule 9). */
export const workspaceDeletions = table(
  'workspace_deletions',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    scheduledAt: text('scheduled_at').notNull(),
    scheduledFor: text('scheduled_for').notNull(),
    requestedBy: text('requested_by').notNull(),
    canceledAt: text('canceled_at'),
    canceledBy: text('canceled_by'),
    confirmedAt: text('confirmed_at'),
    completedAt: text('completed_at'),
  },
  (t) => [index('workspace_deletions_ws_idx').on(t.workspaceId)],
)

/**
 * Workspace rules (WS-1, migration 662): a suspension, a legal hold, the owner's terms and who
 * accepted them. One current suspension and one hold per workspace; terms are versioned and the
 * newest version is the current one. The rules themselves live in `core/workspace/*`.
 */
export const workspaceSuspensions = table('workspace_suspensions', {
  workspaceId: text('workspace_id')
    .primaryKey()
    .references(() => workspaces.id),
  reason: text('reason').notNull(),
  sinceMs: integer('since_ms').notNull(),
  endsAtMs: integer('ends_at_ms'),
  setBy: text('set_by').notNull(),
})

/**
 * A legal hold: the state that freezes deletion and retention for what it names (#6371). It names
 * either one workspace or the install itself, so the row is keyed on a surrogate `id` and
 * `workspace_id` is nullable, NULL meaning the install. While `workspace_id` was the primary key the
 * install had no row it could carry at all: a primary key cannot be null.
 *
 * One hold per workspace is the index below. At most one install row is the partial unique index
 * migration 820 creates over the constant `1` where `workspace_id` IS NULL; it is written there
 * rather than here because this schema's renderer maps an index's columns to column names
 * (`createIndexSql` in `schema-ddl.ts`), and a constant has no name to map.
 */
export const workspaceLegalHolds = table(
  'workspace_legal_holds',
  {
    id: text('id').primaryKey(),
    /** The workspace the hold names, or NULL when it names the install. */
    workspaceId: text('workspace_id').references(() => workspaces.id),
    authorityRef: text('authority_ref').notNull(),
    endsAtMs: integer('ends_at_ms'),
    openEnded: integer('open_ended', { mode: 'boolean' }).notNull().default(false),
    sinceMs: integer('since_ms').notNull(),
    setBy: text('set_by').notNull(),
  },
  (t) => [
    uniqueIndex('workspace_legal_holds_workspace_uq')
      .on(t.workspaceId)
      .where(sql`"workspace_id" IS NOT NULL`),
  ],
)

export const workspaceTerms = table(
  'workspace_terms',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    version: integer('version').notNull(),
    text: text('text').notNull(),
    setBy: text('set_by').notNull(),
    setAt: text('set_at').notNull(),
  },
  (t) => [uniqueIndex('workspace_terms_ws_version_idx').on(t.workspaceId, t.version)],
)

export const workspaceTermsAcceptances = table(
  'workspace_terms_acceptances',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    memberId: text('member_id').notNull(),
    version: integer('version').notNull(),
    acceptedAt: text('accepted_at').notNull(),
    timezone: text('timezone').notNull(),
    invitationId: text('invitation_id').notNull(),
  },
  (t) => [uniqueIndex('workspace_terms_acc_member_idx').on(t.workspaceId, t.memberId, t.version)],
)

/**
 * What the owner was last told about each limit (WS-2, migration 663, ALW-002 rule 1 and ALW-003
 * rule 4): one row per workspace and limit, so a warning is told once per continuous approach and a
 * dismissal lasts until the state clears. The decision is `core/admin/limit-warnings.ts`.
 */
export const limitWarningLedger = table(
  'limit_warning_ledger',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    limitKey: text('limit_key').notNull(),
    lastNotifiedState: text('last_notified_state').notNull(),
    dismissedForApproach: integer('dismissed_for_approach', { mode: 'boolean' })
      .notNull()
      .default(false),
  },
  (t) => [uniqueIndex('limit_warning_ledger_ws_key_idx').on(t.workspaceId, t.limitKey)],
)

/** Invitation mail delivery events (WS-2, MLG-001 to MLG-003, migration 664). Append-only: each row
 * is one mail system event or one owner resend, and the latest row is the invitation's mail state. */
export const inviteMailEvents = table(
  'invite_mail_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    inviteId: text('invite_id').notNull(),
    address: text('address').notNull(),
    state: text('state').notNull(),
    bounceKind: text('bounce_kind'),
    actorId: text('actor_id'),
    source: text('source').notNull(),
    at: text('at').notNull(),
  },
  (t) => [index('invite_mail_events_ws_invite_idx').on(t.workspaceId, t.inviteId)],
)

/**
 * The workspace audit record (ADX-001 rule 10). Append-only: corrections are
 * new entries, never edits. The spec pointed at PRM-040's audit table; none
 * exists for admin actions, so this slice adds a workspace-scoped one the
 * permissions bundle's global audit can absorb later.
 */
export const workspaceAuditLog = table(
  'workspace_audit_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    // Null on a row whose change is not about a workspace: a certificate belongs to a learner and a
    // pass mark to a course. The chain key is (scope, scope_key); for a workspace row both are this
    // id, so an existing chain is unchanged (migration 767).
    workspaceId: text('workspace_id'),
    scope: text('scope').notNull().default('workspace'),
    scopeKey: text('scope_key').notNull().default(''),
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    target: text('target').notNull(),
    oldValue: text('old_value', { mode: 'json' }).$type<unknown>(),
    newValue: text('new_value', { mode: 'json' }).$type<unknown>(),
    at: text('at').notNull(),
    // 415 (PRM-040, PRM-042, PRM-043, PRM-044, PRM-047). Added columns; rows written before them keep
    // the defaults, and a null `prev_hash` marks a legacy row the chain walk skips.
    actorType: text('actor_type').notNull().default('principal'),
    actorTokenId: text('actor_token_id'),
    onBehalfOf: text('on_behalf_of'),
    surface: text('surface').notNull().default('web'),
    surfaceDetail: text('surface_detail'),
    targetTitle: text('target_title'),
    capabilityId: text('capability_id'),
    prevHash: text('prev_hash'),
    clientMetaJson: text('client_meta_json'),
  },
  (t) => [
    index('workspace_audit_log_chain_at_idx').on(t.scope, t.scopeKey, t.at),
    index('workspace_audit_log_chain_action_idx').on(t.scope, t.scopeKey, t.action, t.at),
  ],
)
/** Saved audit filters (PRM-045 rule 5): a named query per principal, never its results. */
export const auditSavedFilters = table(
  'audit_saved_filters',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    principalId: text('principal_id').notNull(),
    name: text('name').notNull(),
    filterJson: text('filter_json', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('audit_saved_filters_name_uq').on(t.workspaceId, t.principalId, t.name)],
)
/** Page access grants (PRM-004 to PRM-008): who holds which role on a page or its tree. */
export const accessGrants = table(
  'access_grants',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    scope: text('scope').notNull().default('page'),
    principalKind: text('principal_kind').notNull().default('user'),
    principalId: text('principal_id').notNull(),
    role: text('role').notNull(),
    effect: text('effect').notNull().default('allow'),
    expiresAtMs: integer('expires_at_ms'),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('access_grants_principal_uq').on(
      t.workspaceId,
      t.pageId,
      t.principalKind,
      t.principalId,
    ),
    index('access_grants_page_idx').on(t.workspaceId, t.pageId),
  ],
)
/** Share links (PRM-010): the token is never stored, only its SHA-256. */
export const accessLinks = table(
  'access_links',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    role: text('role').notNull(),
    expiresAtMs: integer('expires_at_ms'),
    revokedAtMs: integer('revoked_at_ms'),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('access_links_hash_uq').on(t.tokenHash),
    index('access_links_page_idx').on(t.workspaceId, t.pageId),
  ],
)
