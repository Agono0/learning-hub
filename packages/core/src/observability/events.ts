/**
 * An event has a name, a time and a small fixed shape (spec 22.21, REL-2301 and REL-2302).
 *
 * An event name is `<domain>.<object>.<action>` in lowercase and keeps its meaning across releases
 * (REL-2301 rules 1 and 2). An event carries a UTC instant, its name and the fields its entry lists,
 * and no others (rule 3), and it is append-only (rule 5). The registry is the one place a shape is
 * stated, and a name that differs from another only by case or punctuation is refused, so two names
 * cannot mean the same thing by accident (rule 7).
 *
 * An event never carries content or a personal identifier: no text, no query string, no address, and
 * a count is a number rather than a list (REL-2302 rules 1 to 6). A field whose name suggests free
 * text is refused unless it is a stated count field (rule 8).
 */

export interface EventField {
  readonly name: string
  readonly kind: 'id' | 'count' | 'reason' | 'enum' | 'instant'
}

export interface EventEntry {
  readonly name: string
  readonly fields: readonly EventField[]
  /** The meaning this name has. A changed meaning needs a new name. */
  readonly meaning: string
}

export const EVENT_NAME_PATTERN = /^[a-z][a-z0-9]*(\.[a-z][a-z0-9-]*){2}$/

/** REL-2302 rule 8: these names are refused unless the field is a stated count. */
export const FREE_TEXT_FIELD_NAMES = [
  'body',
  'text',
  'message',
  'query',
  'note',
  'content',
] as const

export const EVENT_REGISTRY: readonly EventEntry[] = [
  {
    // Kept in step with PLACEMENT_EVENT_ENTRY in courses/placement.ts; importing it here would
    // make a module cycle, because placement.ts reads EventEntry and recordEvent from this file.
    name: 'placement.check.completed',
    meaning: 'A learner finished a placement check in a course and was placed at a unit.',
    fields: [
      { name: 'courseId', kind: 'id' },
      { name: 'correctCount', kind: 'count' },
      { name: 'itemCount', kind: 'count' },
    ],
  },
  {
    name: 'review.card.graded',
    meaning: 'A card was graded and its next interval set.',
    fields: [
      { name: 'cardId', kind: 'id' },
      { name: 'deckId', kind: 'id' },
      { name: 'grade', kind: 'enum' },
      { name: 'elapsedMs', kind: 'count' },
    ],
  },
  {
    name: 'notification.delivery.decided',
    meaning: 'A notification delivery was decided, with its reason.',
    fields: [
      { name: 'deliveryId', kind: 'id' },
      { name: 'reason', kind: 'reason' },
      { name: 'channel', kind: 'enum' },
    ],
  },
  {
    name: 'search.results.counted',
    meaning: 'A search ran and its result count was recorded.',
    fields: [
      { name: 'filters', kind: 'enum' },
      { name: 'resultCount', kind: 'count' },
    ],
  },
]

export type EventRefusal =
  'bad-name' | 'name-collision' | 'free-text-field' | 'unknown-field' | 'name-not-registered'

export interface RecordedEvent {
  readonly name: string
  readonly at: string
  readonly fields: Readonly<Record<string, string | number>>
}

/** Rule 7: no two names differ only by case or punctuation. */
export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '')
}

export function registryProblems(
  registry: readonly EventEntry[] = EVENT_REGISTRY,
): readonly { readonly name: string; readonly problem: EventRefusal }[] {
  const problems: { name: string; problem: EventRefusal }[] = []
  const seen = new Map<string, string>()
  for (const entry of registry) {
    if (!EVENT_NAME_PATTERN.test(entry.name))
      problems.push({ name: entry.name, problem: 'bad-name' })
    const key = normalizeName(entry.name)
    const previous = seen.get(key)
    if (previous) problems.push({ name: entry.name, problem: 'name-collision' })
    seen.set(key, entry.name)
    for (const field of entry.fields) {
      const freeText = (FREE_TEXT_FIELD_NAMES as readonly string[]).includes(field.name)
      if (freeText && field.kind !== 'count') {
        problems.push({ name: entry.name, problem: 'free-text-field' })
      }
    }
  }
  return problems
}

/**
 * Rules 3 and 4: an event carries exactly the fields its entry lists. An extra field, a missing
 * field or a name that is not in the registry is refused rather than stored.
 */
export function recordEvent(
  input: {
    readonly name: string
    readonly at: string
    readonly fields: Readonly<Record<string, string | number>>
  },
  registry: readonly EventEntry[] = EVENT_REGISTRY,
): RecordedEvent {
  const entry = registry.find((candidate) => candidate.name === input.name)
  if (!entry) throw new Error(`event ${input.name} is not in the registry`)
  if (Number.isNaN(Date.parse(input.at))) throw new Error('an event carries a real UTC instant')
  const allowed = new Set(entry.fields.map((field) => field.name))
  for (const key of Object.keys(input.fields)) {
    if (!allowed.has(key)) throw new Error(`event ${input.name} has no field ${key}`)
  }
  for (const field of entry.fields) {
    if (input.fields[field.name] === undefined) {
      throw new Error(`event ${input.name} is missing its field ${field.name}`)
    }
  }
  return {
    name: entry.name,
    at: new Date(Date.parse(input.at)).toISOString(),
    fields: { ...input.fields },
  }
}
