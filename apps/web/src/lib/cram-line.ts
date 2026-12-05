/**
 * Cram mode wording (PLN-124). Pure: turns a plan's cram summary into the line under the plan.
 *
 * The honest line is shown in full under the schedule, never in a tooltip, and the count of cards
 * ranked on an estimated time sits beside the ranking, so a screenshot cannot read as a promise.
 */
import type { PrepPlanDto } from '@/components/exam-prep/types'

export interface CramLine {
  /** One sentence naming the mode and the days left. */
  text: string
  /** How the ranking was made, including the estimated count and the unchanged ceiling. */
  detail: string
  /** What cramming cannot do. Shown as it stands. */
  honestLine: string
}

const days = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'}`

export function cramLine(plan: PrepPlanDto | undefined | null): CramLine | null {
  const cram = plan?.cram
  if (!cram) return null
  const left = cram.daysToExam
  const text =
    left === null
      ? 'Cram mode: ranked by gain per minute.'
      : left === 0
        ? 'Cram mode: the exam is today, ranked by gain per minute.'
        : `Cram mode: ${days(left)} left, ranked by gain per minute.`
  const ceiling = `The daily limit stays at ${cram.perDay} reviews.`
  const detail =
    cram.estimatedCards === 0
      ? `Every card in this plan has a measured review time. ${ceiling}`
      : `${cram.estimatedCards} ${cram.estimatedCards === 1 ? 'card has' : 'cards have'} no measured review time and ${cram.estimatedCards === 1 ? 'is' : 'are'} ranked on the ${Math.round(cram.fallbackSeconds)} s median, so the ranking is partly estimated. ${ceiling}`
  return { text, detail, honestLine: cram.honestLine }
}

/** The sentence beside the switch, before a plan is built. */
export function cramWindowHint(windowDays: number): string {
  return `Cram mode opens ${days(windowDays)} before the exam. It never raises your daily limit and it is not a predicted grade.`
}
