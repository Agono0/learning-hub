/**
 * Which stored debate a studio ruling belongs to (DBA-101, /debate).
 *
 * The studio judges one library case at a time. The page used to file the ruling against whichever
 * debate happened to be open, because `onSaveVerdict` discarded the case slug it was handed, and a
 * studio ruling written while no debate was open was dropped without a request at all.
 *
 * A stored debate row carries no case slug, so the case is recovered from the topic the two share:
 * the arena list returns every case with its topic and every debate with its own. When the case has
 * no stored debate, this returns null and the caller opens one with `start_case`, which already
 * stores a debate and returns it with its id.
 */

export interface DebateCaseOption {
  slug: string
  topic: string
}

export interface DebateTargetOption {
  id: number
  topic: string
}

/** The topic a library case is argued about, or null when the slug is not in the library. */
export function caseTopicFor(slug: string, cases: readonly DebateCaseOption[]): string | null {
  return cases.find((c) => c.slug === slug)?.topic ?? null
}

export function resolveCaseDebateId(input: {
  slug: string
  cases: readonly DebateCaseOption[]
  debates: readonly DebateTargetOption[]
  openDebateId: number | null
  openCaseSlug: string | null
}): number | null {
  const topic = caseTopicFor(input.slug, input.cases)
  if (topic !== null) {
    const stored = input.debates.find((d) => d.topic === topic)
    if (stored) return stored.id
  }
  if (input.openDebateId !== null && input.openCaseSlug === input.slug) return input.openDebateId
  return null
}
