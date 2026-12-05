'use client'

/**
 * The create-a-course form's answers: the topic, the level, the goal, the hours, the weeks, the
 * language, the preferences and the reply format.
 *
 * The page puts two tabs over one job, and switching to "Import a file" unmounts the form; a reload
 * takes it too, and the answers are what the reader typed rather than something the page can rebuild.
 *
 * What is deliberately not kept: the generated prompt. It is the server's answer to these answers,
 * and the page already clears it whenever an answer changes, because a prompt for an old form is a
 * lie. Storing it would cache a server answer against a form that may have moved on since.
 *
 * One slot: the reader is writing one course at a time, and a different topic replaces the draft.
 */
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import type { PromptRequest } from '@/lib/curriculum-api'

export const COURSE_FORM_DRAFT_KEY = 'lh.courses.new.form-draft.v1'

const FORMATS: readonly string[] = ['json', 'yaml', 'markdown']

const text = (value: unknown): string | undefined =>
  typeof value === 'string' ? value : undefined

const count = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined

/** The stored answers, parsed; null when there is none, it is another version, or it is unusable. */
export function parseFormDraft(raw: string | null): PromptRequest | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as { v?: unknown; form?: unknown }
    if (parsed.v !== 1) return null
    if (typeof parsed.form !== 'object' || parsed.form === null) return null
    const f = parsed.form as Record<string, unknown>
    const draft: PromptRequest = { topic: text(f.topic) ?? '' }
    const currentLevel = text(f.currentLevel)
    if (currentLevel !== undefined) draft.currentLevel = currentLevel
    const goal = text(f.goal)
    if (goal !== undefined) draft.goal = goal
    const hoursPerWeek = count(f.hoursPerWeek)
    if (hoursPerWeek !== undefined) draft.hoursPerWeek = hoursPerWeek
    const weeks = count(f.weeks)
    if (weeks !== undefined) draft.weeks = weeks
    const language = text(f.language)
    if (language !== undefined) draft.language = language
    const style = text(f.style)
    if (style !== undefined) draft.style = style
    const format = text(f.format)
    if (format !== undefined && FORMATS.includes(format)) {
      draft.format = format as PromptRequest['format']
    }
    if (typeof f.projects === 'boolean') draft.projects = f.projects
    // A form nobody typed in is not a draft: restoring it would only put the page's own defaults back.
    const typed = [draft.topic, currentLevel, goal, language, style].some(
      (value) => typeof value === 'string' && value.trim().length > 0,
    )
    return typed ? draft : null
  } catch {
    return null
  }
}

/** The saved answers, or null when there are none or the device refused the read. */
export function readFormDraft(): PromptRequest | null {
  return parseFormDraft(readDeviceStorage(COURSE_FORM_DRAFT_KEY))
}

/** Store the answers. Returns false when the device refused the write. */
export function writeFormDraft(form: PromptRequest): boolean {
  return writeDeviceStorage(COURSE_FORM_DRAFT_KEY, JSON.stringify({ v: 1, form }))
}

/** Forget the answers: once the prompt is built, the form has done its job. */
export function clearFormDraft(): boolean {
  return writeDeviceStorage(COURSE_FORM_DRAFT_KEY, '')
}
