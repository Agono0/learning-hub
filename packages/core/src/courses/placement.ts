/**
 * Learner placement (spec 20.7, LMS-081). Pure rules: no I/O, no clock.
 *
 * A placement check is offered, never required. It draws at most 15 items from the course's own
 * question bank, places the learner at a unit and not at a mark, and says what it measured and what
 * it did not. It never locks a lesson: the placement only changes which lesson the plan schedules
 * first. A learner who skips writes nothing, so a skipped check can never be shown later as a result.
 *
 * A bank item joins the check when its exercise carries a `placementUnit` key naming a unit slug of
 * the course. Those items are placement only (rule 7): `examEligible` keeps them out of the graded
 * final exam of the same course.
 */
import { recordEvent, type EventEntry, type RecordedEvent } from '../observability/events'
import type { CourseOutline } from './outline'
import type { BankItem } from './question-bank'

/** The longest check (rule 2, a proposal). */
export const PLACEMENT_MAX_ITEMS = 15
/** The check takes under this many minutes at the stated pace (rule 2). */
export const PLACEMENT_MAX_MINUTES = 10
/** Days before a learner may retake the check (rule 5, a proposal). */
export const PLACEMENT_RETAKE_DAYS = 7
/** The share of a unit's items a learner must get right for the unit to count as shown (proposal). */
export const PLACEMENT_UNIT_PASS = 0.6

const DAY = 86_400_000

/** Exercise types a placement check can show and grade without a runner or a rubric. */
export const PLACEMENT_TYPES = ['mcq', 'multi', 'truefalse'] as const
export type PlacementType = (typeof PLACEMENT_TYPES)[number]

/** The key on a bank item's exercise that names the unit slug the item belongs to. */
export const PLACEMENT_UNIT_KEY = 'placementUnit'

/** The unit slug an item is tagged with, or null when it is not a placement item. */
export function placementUnitOf(exercise: Record<string, unknown>): string | null {
  const raw = exercise[PLACEMENT_UNIT_KEY]
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null
}

/** True when the item is tagged for placement, whatever its type. */
export function isPlacementItem(item: BankItem): boolean {
  return placementUnitOf(item.exercise) !== null
}

/** Rule 7: the graded exam of the same course never draws a placement item. */
export function examEligible(items: BankItem[]): BankItem[] {
  return items.filter((i) => !isPlacementItem(i))
}

function isPlacementType(value: unknown): value is PlacementType {
  return typeof value === 'string' && (PLACEMENT_TYPES as readonly string[]).includes(value)
}

/** The items that can be drawn: tagged with a unit this course has, and of a type we can grade. */
export function eligiblePlacementItems(items: BankItem[], unitSlugs: string[]): BankItem[] {
  const known = new Set(unitSlugs)
  return items.filter((i) => {
    const unit = placementUnitOf(i.exercise)
    return unit !== null && known.has(unit) && isPlacementType(i.exercise.type)
  })
}

/**
 * At most `max` items, spread over the units in course order: one from each unit in turn, so a
 * short check still touches every unit it has items for, and the result is the same on every call.
 * The shown order follows the course, earliest unit first.
 */
export function selectPlacementItems(
  eligible: BankItem[],
  unitSlugs: string[],
  max: number = PLACEMENT_MAX_ITEMS,
): BankItem[] {
  const limit = Math.max(0, Math.min(Math.trunc(max), PLACEMENT_MAX_ITEMS))
  const queues = unitSlugs.map((slug) =>
    eligible
      .filter((i) => placementUnitOf(i.exercise) === slug)
      .sort((a, b) => a.position - b.position || a.key.localeCompare(b.key)),
  )
  const picked = new Set<string>()
  let progressed = true
  for (let round = 0; picked.size < limit && progressed; round++) {
    progressed = false
    for (const q of queues) {
      const item = q[round]
      if (!item || picked.size >= limit) continue
      picked.add(item.key)
      progressed = true
    }
  }
  const order: BankItem[] = []
  for (const q of queues) for (const i of q) if (picked.has(i.key)) order.push(i)
  return order
}

/** Minutes the check is stated to take: a minute per item at most, never above the cap. */
export function placementMinutes(itemCount: number): number {
  return Math.min(PLACEMENT_MAX_MINUTES - 1, Math.max(1, Math.ceil(itemCount * 0.6)))
}

/**
 * What the learner sees of an item. A whitelist per type: the prompt and the options, and none of
 * the answer, the explanation, the hint or the reasons, which would give the answer away.
 */
export interface PublicPlacementItem {
  key: string
  type: PlacementType
  prompt: string
  options: string[]
}

export function publicPlacementItem(item: BankItem): PublicPlacementItem | null {
  const ex = item.exercise
  if (!isPlacementType(ex.type)) return null
  const prompt = typeof ex.prompt === 'string' ? ex.prompt : ''
  const options =
    ex.type === 'truefalse'
      ? []
      : Array.isArray(ex.options)
        ? ex.options.filter((o): o is string => typeof o === 'string')
        : []
  return { key: item.key, type: ex.type, prompt, options }
}

/** One answered item, after grading, tagged with the unit it belongs to. */
export interface PlacementAnswer {
  unit: string
  /** 0 to 1 from the exercise grader; counted right only at 1. */
  score: number
}

export interface UnitTally {
  unit: string
  asked: number
  right: number
  shown: boolean
}

export interface PlacementOutcome {
  /** The unit the plan starts at. Never null for a course with units. */
  placedUnit: string
  rightCount: number
  itemCount: number
  perUnit: UnitTally[]
}

/**
 * Places the learner at a unit (rule 3). Units are read in course order. A unit with items counts as
 * shown when at least {@link PLACEMENT_UNIT_PASS} of its items are right. The placement is the first
 * unit that has items and was not shown. When every tested unit was shown, it is the unit after the
 * last tested one, or the last unit when none follows: the check cannot say more than that.
 * Returns null when nothing was answered, so an empty submission places nobody.
 */
export function placeLearner(
  unitSlugs: string[],
  answers: PlacementAnswer[],
): PlacementOutcome | null {
  if (answers.length === 0 || unitSlugs.length === 0) return null
  const perUnit: UnitTally[] = []
  for (const unit of unitSlugs) {
    const mine = answers.filter((a) => a.unit === unit)
    if (mine.length === 0) continue
    const right = mine.filter((a) => a.score >= 1).length
    perUnit.push({
      unit,
      asked: mine.length,
      right,
      shown: right / mine.length >= PLACEMENT_UNIT_PASS,
    })
  }
  if (perUnit.length === 0) return null
  const rightCount = perUnit.reduce((n, u) => n + u.right, 0)
  const itemCount = perUnit.reduce((n, u) => n + u.asked, 0)
  const firstGap = perUnit.find((u) => !u.shown)
  if (firstGap) return { placedUnit: firstGap.unit, rightCount, itemCount, perUnit }
  const lastTested = perUnit[perUnit.length - 1]!.unit
  const next = unitSlugs[unitSlugs.indexOf(lastTested) + 1]
  return { placedUnit: next ?? lastTested, rightCount, itemCount, perUnit }
}

export interface RetakeState {
  allowed: boolean
  /** When the retake opens, in ms; null when it is open now or no check was taken. */
  opensAt: number | null
}

/** Rule 5: one retake, no sooner than 7 days after the latest check. */
export function placementRetake(latestAt: number | null, now: number): RetakeState {
  if (latestAt === null) return { allowed: true, opensAt: null }
  const opens = latestAt + PLACEMENT_RETAKE_DAYS * DAY
  return now >= opens ? { allowed: true, opensAt: null } : { allowed: false, opensAt: opens }
}

/**
 * Rule 6: the plan schedules the placed unit's lessons first and the earlier units after them.
 * Nothing is removed and nothing is locked: the result holds every unit exactly once.
 */
export function scheduleOrder(unitSlugs: string[], placedUnit: string | null): string[] {
  const at = placedUnit ? unitSlugs.indexOf(placedUnit) : -1
  if (at <= 0) return unitSlugs.slice()
  return [...unitSlugs.slice(at), ...unitSlugs.slice(0, at)]
}

/** The statements a result page must make (rule 4), as message keys, so both languages say them. */
export const PLACEMENT_RESULT_NOTES = [
  'placementCheck.note.rough',
  'placementCheck.note.adjusts',
  'placementCheck.note.opens',
] as const

/**
 * The outline the study plan allocates minutes over (rule 6). The module the learner was placed at
 * comes first, the modules after it follow, and the earlier modules come last. Every module and
 * every lesson is still there once, with its own course position, so nothing is locked or dropped:
 * only the order the plan spends the learner's weeks in changes. With no placement, or a module that
 * is not in the outline, the outline comes back as it was.
 */
export function placeOutline(outline: CourseOutline, placedModuleId: number | null): CourseOutline {
  if (placedModuleId === null) return outline
  const ids = outline.modules.map((m) => String(m.id))
  const order = scheduleOrder(ids, String(placedModuleId))
  if (order.every((id, i) => id === ids[i])) return outline
  const byId = new Map(outline.modules.map((m) => [String(m.id), m]))
  return { ...outline, modules: order.map((id) => byId.get(id)!) }
}

/**
 * The event a finished check emits (spec LMS-081 names it `placement.completed`; the event registry
 * wants `<domain>.<object>.<action>`, so it is `placement.check.completed`). It carries the course
 * id and two counts, no unit title, no answer and no learner id (REL-2302).
 */
export const PLACEMENT_EVENT_ENTRY: EventEntry = {
  name: 'placement.check.completed',
  meaning: 'A learner finished a placement check in a course and was placed at a unit.',
  fields: [
    { name: 'courseId', kind: 'id' },
    { name: 'correctCount', kind: 'count' },
    { name: 'itemCount', kind: 'count' },
  ],
}

export function placementCompletedEvent(input: {
  courseId: number
  correctCount: number
  itemCount: number
  at: number
}): RecordedEvent {
  return recordEvent(
    {
      name: PLACEMENT_EVENT_ENTRY.name,
      at: new Date(input.at).toISOString(),
      fields: {
        courseId: String(input.courseId),
        correctCount: input.correctCount,
        itemCount: input.itemCount,
      },
    },
    [PLACEMENT_EVENT_ENTRY],
  )
}
