/**
 * References to skills that the course does not define.
 *
 * `validateLhcf` repairs these silently (it adds a placeholder skill for a
 * lesson or project reference and drops an unknown prerequisite). That is
 * right for importing a rough file, but wrong after a refactor or a merge:
 * a skill someone deleted would come back, and a prerequisite would vanish.
 * These helpers look at the draft before validation so the caller can refuse.
 */

type Draft = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

const list = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []

export function danglingSkillRefs(course: Draft): string[] {
  return danglingSkillRefEntries(course).map((r) => r.text)
}

/** Dangling references in `after` that were not already dangling in `before`. */
export function newDanglingRefs(before: Draft, after: Draft): string[] {
  const had = new Set(danglingSkillRefs(before))
  return danglingSkillRefs(after).filter((x) => !had.has(x))
}

/** One dangling reference, with enough structure for a fix to be applied to the draft. */
export interface DanglingRef {
  /** What holds the reference. */
  owner: 'skill' | 'lesson' | 'project'
  ownerSlug: string
  /** `requires` on a skill, `uses` on a lesson or project. */
  relation: 'requires' | 'uses'
  /** The slug nothing defines. */
  missingSlug: string
  /** The sentence the author reads. */
  text: string
}

/** Every dangling reference in the draft, structured (LMS-270 rules 1 and 2 need this). */
export function danglingSkillRefEntries(course: Draft): DanglingRef[] {
  const skills = Array.isArray(course.skills) ? (course.skills as Draft[]) : []
  const known = new Set(skills.map((s) => String(s?.slug)))
  const out: DanglingRef[] = []
  for (const s of skills)
    for (const r of list(s?.requires))
      if (!known.has(r))
        out.push({
          owner: 'skill',
          ownerSlug: String(s?.slug),
          relation: 'requires',
          missingSlug: r,
          text: `skill "${s?.slug}" requires "${r}"`,
        })
  for (const m of (Array.isArray(course.modules) ? course.modules : []) as Draft[])
    for (const l of (Array.isArray(m?.lessons) ? m.lessons : []) as Draft[])
      for (const r of list(l?.skills))
        if (!known.has(r))
          out.push({
            owner: 'lesson',
            ownerSlug: String(l?.slug),
            relation: 'uses',
            missingSlug: r,
            text: `lesson "${l?.slug}" uses "${r}"`,
          })
  for (const p of (Array.isArray(course.projects) ? course.projects : []) as Draft[])
    for (const r of list(p?.skills))
      if (!known.has(r))
        out.push({
          owner: 'project',
          ownerSlug: String(p?.slug),
          relation: 'uses',
          missingSlug: r,
          text: `project "${p?.slug}" uses "${r}"`,
        })
  return out
}

/** The two fixes LMS-270 offers. Neither is applied without the author picking one (rule 3). */
export type DanglingFix = 'add-skill' | 'remove-reference'

/** What the author is about to change, shown before they choose (rule 4). */
export function danglingFixPreview(ref: DanglingRef, fix: DanglingFix): string {
  return fix === 'add-skill'
    ? `Add a skill with the slug "${ref.missingSlug}" and an empty description, so ${ref.text} resolves.`
    : `Remove "${ref.missingSlug}" from ${ref.owner} "${ref.ownerSlug}", so the reference is gone.`
}

const clone = (course: Draft): Draft => JSON.parse(JSON.stringify(course)) as Draft

/**
 * Apply one fix to a copy of the draft. The caller re-runs `danglingSkillRefs` afterwards (rule 5),
 * and because this is an ordinary edit to the course text it can be undone (rule 6).
 */
export function applyDanglingFix(course: Draft, ref: DanglingRef, fix: DanglingFix): Draft {
  const next = clone(course)
  if (fix === 'add-skill') {
    const skills = Array.isArray(next.skills) ? (next.skills as Draft[]) : []
    if (!skills.some((s) => String(s?.slug) === ref.missingSlug))
      skills.push({ slug: ref.missingSlug, title: ref.missingSlug, description: '' })
    next.skills = skills
    return next
  }
  const strip = (holder: Draft, key: string): void => {
    const values = Array.isArray(holder?.[key]) ? (holder[key] as unknown[]) : null
    if (values === null) return
    holder[key] = values.filter((v) => v !== ref.missingSlug)
  }
  if (ref.owner === 'skill') {
    for (const s of (Array.isArray(next.skills) ? next.skills : []) as Draft[])
      if (String(s?.slug) === ref.ownerSlug) strip(s, 'requires')
  } else if (ref.owner === 'lesson') {
    for (const m of (Array.isArray(next.modules) ? next.modules : []) as Draft[])
      for (const l of (Array.isArray(m?.lessons) ? m.lessons : []) as Draft[])
        if (String(l?.slug) === ref.ownerSlug) strip(l, 'skills')
  } else {
    for (const p of (Array.isArray(next.projects) ? next.projects : []) as Draft[])
      if (String(p?.slug) === ref.ownerSlug) strip(p, 'skills')
  }
  return next
}

/** How many dangling references the draft has, exactly, for the count on a course card (LMS-268). */
export function danglingRefCount(course: Draft): number {
  return danglingSkillRefEntries(course).length
}
