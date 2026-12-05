/**
 * A hand slug field (LMS-302). Authors may type their own slug for a course, module or lesson
 * instead of taking the one `slugify` derives from the title.
 *
 * The check never changes what the author typed without saying so, and never accepts a slug that
 * would collide with a sibling or break the LHCF slug shape. Arabic titles still get the hash
 * fallback from `slugify` when the author leaves the field empty.
 */
import { slugify } from '../lhcf/slug'

export const HAND_SLUG_MAX = 60
const SLUG_SHAPE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export type HandSlugProblem = 'empty' | 'too-long' | 'not-ascii' | 'bad-shape' | 'taken'

export interface HandSlugResult {
  ok: boolean
  /** The slug to store. Equal to `normalized` when ok, otherwise the suggestion. */
  slug: string
  /** What the author typed, trimmed and lowercased with spaces turned into hyphens. */
  normalized: string
  problem?: HandSlugProblem
  message: string
  /** A free slug near the one typed, when it is taken. */
  suggestion?: string
}

/** Turn typed text into the closest slug shape without dropping letters silently. */
export function normalizeHandSlug(typed: string): string {
  return typed
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** First free `base`, `base-2`, `base-3` … against the taken set. */
export function freeSlug(base: string, taken: ReadonlySet<string>): string {
  let candidate = base
  for (let n = 2; taken.has(candidate); n++) candidate = `${base}-${n}`
  return candidate
}

/**
 * Check one typed slug.
 * @param typed what the author typed
 * @param title the item's title, used to suggest a slug when the field is empty or not ASCII
 * @param siblings slugs already used in the same scope, NOT including this item's own current slug
 */
export function checkHandSlug(
  typed: string,
  title: string,
  siblings: ReadonlySet<string>,
): HandSlugResult {
  const normalized = normalizeHandSlug(typed)
  if (!normalized) {
    const slug = freeSlug(slugify(title, HAND_SLUG_MAX), siblings)
    return {
      ok: false,
      slug,
      normalized,
      problem: 'empty',
      message: 'The slug is empty. A slug from the title is suggested.',
      suggestion: slug,
    }
  }
  if (!/^[\x00-\x7f]+$/.test(normalized)) {
    const slug = freeSlug(slugify(title, HAND_SLUG_MAX), siblings)
    return {
      ok: false,
      slug,
      normalized,
      problem: 'not-ascii',
      message:
        'Slugs use letters a-z, digits and hyphens only. For a title in another script, a stable code from the title is suggested.',
      suggestion: slug,
    }
  }
  if (normalized.length > HAND_SLUG_MAX) {
    const cut = normalized.slice(0, HAND_SLUG_MAX).replace(/-+$/g, '')
    return {
      ok: false,
      slug: freeSlug(cut, siblings),
      normalized,
      problem: 'too-long',
      message: `The slug is ${normalized.length} characters; the limit is ${HAND_SLUG_MAX}.`,
      suggestion: freeSlug(cut, siblings),
    }
  }
  if (!SLUG_SHAPE.test(normalized)) {
    const fixed = normalized
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-{2,}/g, '-')
      .replace(/^-+|-+$/g, '')
    const slug =
      fixed && SLUG_SHAPE.test(fixed)
        ? freeSlug(fixed, siblings)
        : freeSlug(slugify(title, HAND_SLUG_MAX), siblings)
    return {
      ok: false,
      slug,
      normalized,
      problem: 'bad-shape',
      message: 'Slugs use letters a-z, digits and single hyphens only.',
      suggestion: slug,
    }
  }
  if (siblings.has(normalized)) {
    const suggestion = freeSlug(normalized, siblings)
    return {
      ok: false,
      slug: suggestion,
      normalized,
      problem: 'taken',
      message: `"${normalized}" is already used here.`,
      suggestion,
    }
  }
  return { ok: true, slug: normalized, normalized, message: 'Slug is free.' }
}

export interface SlugRename {
  from: string
  to: string
}

/**
 * Renaming a slug changes the key learner progress is stored under. State that, once, so the
 * screen can show it before the author confirms. Returns `null` when nothing changes.
 */
export function slugRenameWarning(rename: SlugRename, hasLearners: boolean): string | null {
  if (rename.from === rename.to) return null
  return hasLearners
    ? `Learners already have progress under "${rename.from}". Renaming it to "${rename.to}" will not carry that progress over.`
    : `"${rename.from}" will become "${rename.to}". No learner has progress under it yet.`
}
