/**
 * Workspace creation (WCR-001, spec 15.12).
 *
 * Creating a workspace produces exactly one owner (the creator), a free plan,
 * default settings, no content and no other member — and the whole creation
 * is ONE transaction (rule 3), so a failure leaves no workspace, no member
 * and no settings rows behind. The repo (`packages/db/src/repos/workspaces.ts`)
 * runs that transaction; this module owns the decisions around it:
 *
 * - the creation rate limit (rule 6): creating workspaces is an abuse vector
 *   for storage and email, so one user can only create so many per window;
 * - the slug decision (WCR-002): derive for Latin names, ask otherwise,
 *   validate shape and reserved words, let the transaction check uniqueness
 *   (rule 2 there);
 * - the creation response shape (rule 8): id, slug and the owner's role, and
 *   nothing the client has to guess.
 *
 * Tenant scope decision (documented in the PR): the local app keeps its
 * historical single workspace under the id `local` (9e's convention). Rows
 * created here carry real generated ids; a later hosted slice reconciles
 * `local` with the registry. Adding a workspace id to every pre-existing
 * content table is the expand/backfill/contract programme of MIG-002 and is
 * a slice of its own — this slice adds the tenant registry and every table
 * the admin surface needs, all workspace-keyed from birth.
 */

import { composeWorkspaceDefaults, type CreatorLocale, type WorkspaceDefaults } from './defaults'
import { deriveSlug, validateSlug } from './slug'

/** Creating workspaces is rate-limited per user (rule 6). */
export const WORKSPACE_CREATE_LIMIT = 5
export const WORKSPACE_CREATE_WINDOW_HOURS = 24

export interface CreateWorkspaceInput {
  name: string
  /** Typed slug; when absent, derived from a Latin name or asked for. */
  slug?: string
  creator: CreatorLocale & { id: string }
  now: string
  /** Ids of workspaces this user created inside the rate window (rule 6). */
  recentCreationsByCreator: readonly { createdAt: string }[]
}

export type CreatePlan =
  | { ok: true; name: string; slug: string; defaults: WorkspaceDefaults; ownerRole: 'owner' }
  | { ok: false; reason: string; needsSlug?: boolean }

/**
 * Prepare a creation: rate limit, then slug. Returns the plan the
 * transaction executes, or the refusal to surface.
 *
 * Rule 9's test shape (create, assert one member, one owner role, zero
 * content rows, free plan) and rule 10's forced-failure test run against the
 * repo; everything decision-shaped runs here.
 */
export function planWorkspaceCreation(input: CreateWorkspaceInput): CreatePlan {
  const windowMs = WORKSPACE_CREATE_WINDOW_HOURS * 60 * 60 * 1000
  const nowMs = Date.parse(input.now)
  const recent = input.recentCreationsByCreator.filter(
    (row) => nowMs - Date.parse(row.createdAt) < windowMs,
  )
  if (recent.length >= WORKSPACE_CREATE_LIMIT) {
    return {
      ok: false,
      reason: `workspace creation is limited to ${WORKSPACE_CREATE_LIMIT} per ${WORKSPACE_CREATE_WINDOW_HOURS} hours; creating workspaces is an abuse vector for storage and email`,
    }
  }
  const name = input.name.trim()
  if (name.length === 0) return { ok: false, reason: 'a workspace needs a name' }

  let slug: string
  if (input.slug !== undefined && input.slug.trim() !== '') {
    slug = input.slug.trim().toLowerCase()
  } else {
    const derived = deriveSlug(name)
    if (derived === null) {
      return {
        ok: false,
        reason:
          'this name does not suggest a slug; please choose one (lowercase letters, digits, hyphens)',
        needsSlug: true,
      }
    }
    slug = derived
  }
  const verdict = validateSlug(slug)
  if (!verdict.ok) return { ok: false, reason: verdict.reason, needsSlug: true }

  const { defaults } = composeWorkspaceDefaults(input.creator)
  return { ok: true, name, slug, defaults, ownerRole: 'owner' }
}

/**
 * The creation response (rule 8): id, slug and the owner's role, nothing the
 * client has to guess.
 */
export interface WorkspaceCreatedResponse {
  workspaceId: string
  slug: string
  role: 'owner'
}

export function workspaceCreatedResponse(input: {
  workspaceId: string
  slug: string
}): WorkspaceCreatedResponse {
  return { workspaceId: input.workspaceId, slug: input.slug, role: 'owner' }
}
