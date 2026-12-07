/**
 * Workspace slugs (WCR-002, spec 15.12).
 *
 * A slug is the public, URL-facing name of a workspace. The rules that make
 * it safe to publish:
 *
 * - derivation is from Latin names ONLY (rule 1): an Arabic or otherwise
 *   non-Latin name derives nothing, because a generated transliteration would
 *   be a guess, so the creator is asked to type one;
 * - the shape is 3 to 40 chars of lowercase Latin letters, digits and
 *   hyphens, never starting or ending with a hyphen (rule 4);
 * - reserved words are refused with the reason named (rule 3): the routes we
 *   serve plus the usual service words;
 * - uniqueness is checked in the creating transaction (rule 2) — this module
 *   returns what to check, the repo checks it inside the transaction;
 * - the first change is free inside a stated window and later changes are
 *   refused (rule 5); a change keeps a redirect from the old slug for a
 *   stated period (rule 6), and a slug is never reused while its redirect is
 *   alive (rule 8). Only an EMPTY workspace's one-step delete frees a slug
 *   immediately (WCR-004 rule 5), because there is no content to redirect.
 */

/** Shape limits (rule 4). */
export const SLUG_MIN_LENGTH = 3
export const SLUG_MAX_LENGTH = 40

/** The first change is free inside this window after creation (rule 5). */
export const SLUG_FREE_CHANGE_WINDOW_DAYS = 30

/** How long an old slug keeps redirecting after a change (rule 6). */
export const SLUG_REDIRECT_DAYS = 90

/**
 * Reserved words (rule 3): the first segments of routes the app serves plus
 * the standard service words. A slug equal to one of these would shadow a
 * real route or imply an official surface.
 */
/**
 * Only a slug is checked here, and only the slug creation will actually use:
 * an explicit slug wins and the name is never slugified, so a fixture that
 * passes `slug:` cannot collide with this list.
 */
export const RESERVED_SLUGS: readonly string[] = [
  'api',
  'admin',
  'app',
  'www',
  'help',
  'status',
  'support',
  'settings',
  'login',
  'logout',
  'signup',
  'invite',
  'invites',
  'workspaces',
  'export',
  'import',
  'billing',
  'plans',
  'usage',
  'about',
  'blog',
  'legal',
  'privacy',
  'terms',
  'mail',
  'static',
  'assets',
  'new',
  'join',
]

export type SlugVerdict = { ok: true; slug: string } | { ok: false; reason: string }

/** True when every letter in the name is basic Latin (rule 1's test). */
export function isLatinName(name: string): boolean {
  return /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}]*$/u.test(name)
}

/**
 * Derive a slug from a workspace name, or null when the name is not Latin
 * (rule 1). Lowercases, turns every run of non-alphanumerics into one
 * hyphen, trims hyphens from both ends.
 */
export function deriveSlug(name: string): string | null {
  if (!isLatinName(name)) return null
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug.length > 0 ? slug : null
}

/**
 * Validate a typed or derived slug against the shape and reserved-word rules
 * (rules 3 and 4). Uniqueness is NOT checked here: it belongs to the creating
 * transaction (rule 2), where the repo can refuse a race.
 */
export function validateSlug(slug: string): SlugVerdict {
  if (slug.length < SLUG_MIN_LENGTH) {
    return { ok: false, reason: `a slug needs at least ${SLUG_MIN_LENGTH} characters` }
  }
  if (slug.length > SLUG_MAX_LENGTH) {
    return { ok: false, reason: `a slug can be at most ${SLUG_MAX_LENGTH} characters` }
  }
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return { ok: false, reason: 'a slug is lowercase Latin letters, digits and hyphens only' }
  }
  if (slug.startsWith('-') || slug.endsWith('-')) {
    return { ok: false, reason: 'a slug cannot start or end with a hyphen' }
  }
  if (RESERVED_SLUGS.includes(slug)) {
    return { ok: false, reason: `"${slug}" is reserved for the service itself` }
  }
  return { ok: true, slug }
}

export interface SlugChangeDecision {
  allowed: boolean
  reason: string | null
  /** When allowed, how long the old slug keeps redirecting (rule 6). */
  redirectUntil: string | null
}

/**
 * Decide a slug change (rules 5, 6 and 8).
 *
 * `priorChanges` counts completed changes; the first one inside
 * {@link SLUG_FREE_CHANGE_WINDOW_DAYS} of creation is free, everything later
 * is refused with the reason, because every old link would break. The
 * redirect window keeps old links alive and blocks slug reuse while it runs.
 */
export function decideSlugChange(input: {
  createdAt: string
  priorChanges: number
  now: string
}): SlugChangeDecision {
  const createdMs = Date.parse(input.createdAt)
  const nowMs = Date.parse(input.now)
  const windowMs = SLUG_FREE_CHANGE_WINDOW_DAYS * 24 * 60 * 60 * 1000
  if (input.priorChanges === 0 && nowMs - createdMs <= windowMs) {
    const redirectUntil = new Date(nowMs + SLUG_REDIRECT_DAYS * 24 * 60 * 60 * 1000).toISOString()
    return { allowed: true, reason: null, redirectUntil }
  }
  return {
    allowed: false,
    reason:
      input.priorChanges > 0
        ? 'the slug was already changed once; changing it again would break every old link'
        : `the free change window of ${SLUG_FREE_CHANGE_WINDOW_DAYS} days has passed; changing now would break every old link`,
    redirectUntil: null,
  }
}
