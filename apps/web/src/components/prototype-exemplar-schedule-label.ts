/**
 * Which label a study-plan schedule block shows, as data rather than as JSX.
 *
 * Why this is a module and not three lines inside the component: the branch it decides shipped a
 * `#undefined` to a learner, and a branch that only exists inside a 1,200-line component cannot be
 * tested without rendering the whole studio. `retrievalOrdinal` is optional in the study-plan schema
 * (`packages/core/src/prototype-exemplar/study-plan.ts`), so a refresh block can legitimately have no
 * number: that block says "refresh", and only a block that has an ordinal says "refresh #3". No
 * placeholder is invented for the missing case, and the numbered key stays the only one that takes a
 * number.
 */
export type ScheduleBlockLabel =
  | { key: 's4m.categorization.schedule.frontier' }
  | { key: 's4m.categorization.schedule.refresh' }
  | { key: 's4m.categorization.schedule.refreshNumbered'; ordinal: number }

export function scheduleBlockLabel(block: {
  kind: string
  retrievalOrdinal?: number | undefined
}): ScheduleBlockLabel {
  if (block.kind === 'frontier') return { key: 's4m.categorization.schedule.frontier' }
  if (block.retrievalOrdinal === undefined)
    return { key: 's4m.categorization.schedule.refresh' }
  return { key: 's4m.categorization.schedule.refreshNumbered', ordinal: block.retrievalOrdinal }
}
