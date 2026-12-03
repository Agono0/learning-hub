/**
 * The sub-processor list (SUB-001 to SUB-003, spec 15.47).
 *
 * Who else touches the data, what they touch and where. A compliance page that can
 * disagree with itself is worse than none, so this module keeps one source and
 * every rendering reads it.
 *
 * The rules this module holds:
 *
 * - Every entry carries four facts: name, purpose in plain words, the data
 *   categories it touches and the processing location (SUB-001 rule 1).
 * - The list is dated and the page says when it last changed (rule 2), and any
 *   member can read it, not only owners (rule 3).
 * - A stated location must agree with the residency commitment; a disagreement is
 *   an incident, not a copy edit (rule 4).
 * - A change is announced before it takes effect, with the change summarized next
 *   to the full list and the objection route named, and removals are announced
 *   after they take effect (SUB-002).
 * - The history keeps each version with its date and a diff summary (SUB-002 rule 5,
 *   SUB-003 rule 2), and the owner can download the current list (SUB-003 rule 3).
 */

export interface SubProcessor {
  name: string
  purpose: string
  dataCategories: string[]
  location: string
}

export interface ProcessorList {
  version: number
  updatedOn: string
  entries: SubProcessor[]
}

export const SUB_PROCESSOR_NOTICE_DAYS = 30

export const SUB_PROCESSOR_PAGE_NOTE =
  'This list is the living appendix of the data processing agreement. Every workspace member can read it.'

/** SUB-001 rules 1 to 3 and 5: the page, from the one source. */
export function subProcessorPage(list: ProcessorList): {
  entries: SubProcessor[]
  updatedOn: string
  version: number
  readableBy: 'any member'
  dpaLink: string
  note: string
} {
  return {
    entries: list.entries.map((e) => ({ ...e, dataCategories: [...e.dataCategories] })),
    updatedOn: list.updatedOn,
    version: list.version,
    readableBy: 'any member',
    dpaLink: '/legal/dpa#sub-processors',
    note: SUB_PROCESSOR_PAGE_NOTE,
  }
}

/** SUB-001 rule 4: a stated location that contradicts the residency commitment is an incident. */
export function residencyConflicts(
  list: ProcessorList,
  committedRegions: readonly string[],
): {
  conflicts: { name: string; location: string }[]
  incidentClass: 'subprocessor.residency_conflict' | null
} {
  const conflicts = list.entries
    .filter((e) => !committedRegions.includes(e.location))
    .map((e) => ({ name: e.name, location: e.location }))
  return {
    conflicts,
    incidentClass: conflicts.length > 0 ? 'subprocessor.residency_conflict' : null,
  }
}

export type ProcessorChange = 'added' | 'removed' | 'amended'

export interface ChangeNotice {
  send: boolean
  sendAt: string | null
  kind: ProcessorChange
  subject: string
  lines: string[]
  objectionRoute: string
}

/** SUB-002 rules 1 to 4: the notice, ahead of an addition or amendment, after a removal. */
export function planChangeNotice(input: {
  change: ProcessorChange
  entry: SubProcessor
  effectiveOn: string
  todayIso: string
  objectionRoute: string
}): ChangeNotice {
  const words =
    input.change === 'added'
      ? 'A new sub-processor is being added.'
      : input.change === 'amended'
        ? 'A sub-processor entry is being amended.'
        : 'A sub-processor has been removed.'
  const facts = [
    `Name: ${input.entry.name}`,
    `Purpose: ${input.entry.purpose}`,
    `Data categories: ${input.entry.dataCategories.join(', ')}`,
    `Processing location: ${input.entry.location}`,
  ]
  if (input.change === 'removed') {
    return {
      send: true,
      sendAt: input.todayIso,
      kind: input.change,
      subject: `Sub-processor removed: ${input.entry.name}`,
      lines: [words, ...facts, `It stopped processing on ${input.effectiveOn}.`],
      objectionRoute: input.objectionRoute,
    }
  }
  const leadMs = SUB_PROCESSOR_NOTICE_DAYS * 86_400_000
  const latestSend = new Date(Date.parse(input.effectiveOn) - leadMs).toISOString()
  const sendAt = Date.parse(input.todayIso) < Date.parse(latestSend) ? input.todayIso : latestSend
  return {
    send: true,
    sendAt,
    kind: input.change,
    subject: `Sub-processor change on ${input.effectiveOn}: ${input.entry.name}`,
    lines: [
      words,
      ...facts,
      `This takes effect on ${input.effectiveOn}. You have ${SUB_PROCESSOR_NOTICE_DAYS} days from this notice to object.`,
      `Object through ${input.objectionRoute}.`,
    ],
    objectionRoute: input.objectionRoute,
  }
}

export interface ListVersion {
  version: number
  updatedOn: string
  entries: SubProcessor[]
  summary: string
}

/** SUB-002 rule 5 and SUB-003 rule 2: the history, each version dated with its own summary. */
export function listHistory(versions: readonly ListVersion[]): ListVersion[] {
  return [...versions]
    .sort((a, b) => b.version - a.version)
    .map((v) => ({ ...v, entries: [...v.entries] }))
}

/** SUB-003 rule 3: the owner's own copy, rendered from the same source. */
export function downloadSubProcessorList(list: ProcessorList): { filename: string; body: string } {
  const lines = [
    `Sub-processor list, version ${list.version}, updated ${list.updatedOn}`,
    '',
    ...list.entries.map(
      (e) => `${e.name} | ${e.purpose} | ${e.dataCategories.join(', ')} | ${e.location}`,
    ),
    '',
    'This document renders from the same source as the page in the product.',
  ]
  return {
    filename: `sub-processors-v${list.version}-${list.updatedOn}.txt`,
    body: lines.join('\n'),
  }
}
