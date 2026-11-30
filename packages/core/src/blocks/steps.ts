/**
 * A block that holds a list of steps (DSG-15100..15104).
 *
 * Steps in the order the person wrote them, numbered from one by their place and never by a number
 * the person typed. Adding a step in the middle or taking one out renumbers the rest and leaves no
 * gap. A step marked done keeps its number and its place, and is drawn struck through rather than
 * hidden or moved. A steps block never nests, never indents a step under another, never becomes a
 * task, never reminds anyone and counts nothing. A printed block keeps the numbers and the done
 * marks, prints no control, and leaves an empty step out.
 */
import { formatNumber } from '../i18n'

export const STEPS_LABEL_KEY = 'designer.steps.label'

export const STEPS_ADD_KEY = 'designer.steps.add'

export const STEPS_REMOVE_KEY = 'designer.steps.remove'

export const STEPS_DONE_KEY = 'designer.steps.done'

export const STEPS_HELP_KEY = 'designer.steps.help'

/** One step: the person's own text and their own done mark. */
export interface Step {
  text: string
  done: boolean
}

/** DSG-15100.1: a new block holds one empty step, never five. */
export function newSteps(): Step[] {
  return [{ text: '', done: false }]
}

/** A step added anywhere renumbers the steps after it and leaves no gap. */
export function insertStep(steps: readonly Step[], index: number): Step[] {
  const at = Math.min(Math.max(index, 0), steps.length)
  return [...steps.slice(0, at), { text: '', done: false }, ...steps.slice(at)]
}

/** A step taken out renumbers the rest; its own number is never kept. */
export function removeStep(steps: readonly Step[], index: number): Step[] {
  if (index < 0 || index >= steps.length) return [...steps]
  return steps.filter((_, at) => at !== index)
}

/** The person's own text, kept exactly as typed. */
export function setStepText(steps: readonly Step[], index: number, text: string): Step[] {
  if (index < 0 || index >= steps.length) return [...steps]
  return steps.map((step, at) => (at === index ? { ...step, text } : step))
}

/** DSG-15101.1: a done mark changes nothing about the step's number or place. */
export function toggleStepDone(steps: readonly Step[], index: number): Step[] {
  if (index < 0 || index >= steps.length) return [...steps]
  return steps.map((step, at) => (at === index ? { ...step, done: !step.done } : step))
}

export interface StepView {
  /** The number the block shows: the step's place, counted from one (DSG-15100.2). */
  number: string
  text: string
  done: boolean
  /** A wrapped step lines up after its number rather than under it (DSG-15102.2). */
  hangingIndent: true
  /** A step's text is never shrunk to fit one line. */
  shrink: false
  /** An empty step keeps its number and its height. */
  keepsHeight: boolean
}

export interface StepsView {
  steps: StepView[]
  /** A steps block never nests and never indents a step under another (DSG-15100.5). */
  nested: false
  /** Nothing is counted outside the block (DSG-15101.6). */
  counted: false
  /** The block says nothing about a list with one step (DSG-15100.7). */
  notice: null
}

/** DSG-15100 to DSG-15102: what a page draws for a steps block. */
export function stepsView(
  steps: readonly Step[],
  locale: string,
  numerals?: string | null,
): StepsView {
  return {
    steps: steps.map((step, index) => ({
      number: formatNumber(index + 1, locale, undefined, numerals),
      text: step.text,
      done: step.done,
      hangingIndent: true,
      shrink: false,
      keepsHeight: step.text.trim().length === 0,
    })),
    nested: false,
    counted: false,
    notice: null,
  }
}

export interface StepPrintLine {
  number: string
  text: string
  done: boolean
}

/**
 * DSG-15103: a printed block keeps its numbers and its done marks, prints no control, and leaves an
 * empty step out rather than printing a number with nothing after it.
 */
export function stepPrintLines(
  steps: readonly Step[],
  locale: string,
  numerals?: string | null,
): StepPrintLine[] {
  return stepsView(steps, locale, numerals)
    .steps.filter((step) => step.text.trim().length > 0)
    .map((step) => ({ number: step.number, text: step.text, done: step.done }))
}
