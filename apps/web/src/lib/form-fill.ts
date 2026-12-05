/**
 * Pure helpers for the published form page (FFM-006, FFM-007, FRS-005).
 * Kept out of the component so the rules run in plain node tests: how limits
 * read, which required fields are empty, what the submit body carries, how a
 * server refusal becomes a sentence, and the per-file upload list.
 */
import {
  applyPrefill,
  solveChallenge,
  type Challenge,
  type FieldRules,
  type PrefillOutcome,
  type PrefillTarget,
} from '@learning-hub/core/forms'
import type { PropertyType } from '@learning-hub/core/databases/types'
import { FORM_STRINGS, type FormStrings } from './form-strings'

const EN = FORM_STRINGS.en

export interface PublicField {
  id: string
  /** The property type the server sends (the form field's `propertyType`). */
  type: PropertyType
  label: string
  help: string
  required: boolean
  readOnly: boolean
  /** The owner's rules as the server sends them (FFM-002). A field the owner
   * allowed for a link carries `prefill: true` (FPF-001 rule 1). */
  rules: Partial<FieldRules>
  options: { id: string; label: string }[]
}

/**
 * What the page needs to fill a form from a link (FPF-001). Choice fields carry
 * their option ids only: a link names an option by id, never by its label.
 */
export function prefillTargets(fields: PublicField[]): PrefillTarget[] {
  return fields.map((f) => ({
    id: f.id,
    propertyType: f.type,
    readOnly: f.readOnly,
    rules: f.rules as FieldRules,
    optionIds: f.options.map((o) => o.id),
  }))
}

/**
 * The answers a form starts with from the link's values. The same rules the
 * server uses to mark them (core `prefillMarks`), so the page and the submit
 * path never disagree about what was prefilled.
 */
export function startFromLink(
  fields: PublicField[],
  linkValues: Record<string, string>,
): PrefillOutcome {
  return applyPrefill(prefillTargets(fields), linkValues)
}

export interface PublicUploadRules {
  maxFileBytes: number
  maxFiles: number
  acceptedMimes: string[]
}

/** "10 MB", "512 KB": the size wording of the page language (English by default). */
export function formatBytes(n: number, t: FormStrings = EN): string {
  return t.bytes(n)
}

/** The limits line printed on the field before upload (FFM-006 rule 1). */
export function describeUploadLimits(u: PublicUploadRules, t: FormStrings = EN): string {
  return t.limits(u.maxFiles, u.maxFileBytes, u.acceptedMimes)
}

/** A server upload refusal as one plain sentence naming the limit or list. */
export function uploadRefusalMessage(detail: unknown, t: FormStrings = EN): string {
  const d = (detail ?? {}) as { code?: string; limit?: number; accepted?: string[] }
  switch (d.code) {
    case 'too_large':
      return t.refusal.tooLarge(d.limit ?? 0)
    case 'too_many':
      return t.refusal.tooMany(d.limit ?? 0)
    case 'type_not_accepted':
      return t.refusal.typeNotAccepted(d.accepted ?? [])
    case 'markup_refused':
      return t.refusal.markup
    case 'signature_mismatch':
      return t.refusal.mismatch
    case 'empty':
      return t.refusal.empty
    default:
      return t.refusal.other
  }
}

export type Answers = Record<string, unknown>

const isEmpty = (v: unknown) =>
  v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

/** Required fields that are visible and unanswered (FFM-007 rule 3). A
 * required checkbox must be ticked. The summary names the field. */
export function requiredErrors(
  fields: PublicField[],
  answers: Answers,
  visible: Set<string>,
  t: FormStrings = EN,
): { fieldId: string; message: string }[] {
  const out: { fieldId: string; message: string }[] = []
  for (const f of fields) {
    if (!visible.has(f.id) || f.readOnly || !f.required) continue
    const v = answers[f.id]
    if (f.type === 'checkbox' ? v !== true : isEmpty(v))
      out.push({ fieldId: fieldDomId(f.id), message: t.requiredMsg(f.label) })
  }
  return out
}

/** The element id of a field, shared by the input and the error summary. */
export const fieldDomId = (fieldId: string) => `ff-${fieldId}`

/** The answers to send: visible, writable fields only, numbers as numbers,
 * blanks left out (a blank optional field sends nothing). */
export function submitAnswers(
  fields: PublicField[],
  answers: Answers,
  visible: Set<string>,
): Answers {
  const out: Answers = {}
  for (const f of fields) {
    if (!visible.has(f.id) || f.readOnly) continue
    const v = answers[f.id]
    if (f.type === 'checkbox') {
      if (v !== undefined) out[f.id] = v === true
      continue
    }
    if (isEmpty(v)) continue
    // RSF-001 rule 4: a rating answer carries its own scale, so the value is
    // self-describing after any later scale edit.
    if (f.type === 'number' && f.rules.scale) {
      out[f.id] = { rating: Number(v), scale: f.rules.scale }
      continue
    }
    out[f.id] = f.type === 'number' ? Number(v) : v
  }
  return out
}

/** Server per-field errors mapped to the summary list, in field order. */
export function serverErrors(
  fields: PublicField[],
  errors: Record<string, { message: string }> | undefined,
): { fieldId: string; message: string }[] {
  if (!errors) return []
  return fields
    .filter((f) => errors[f.id])
    .map((f) => ({ fieldId: fieldDomId(f.id), message: `${f.label}: ${errors[f.id].message}` }))
}

/** Solve a proof-of-work challenge in the browser (FRS-005 rule 4). Done in
 * short slices so the page stays responsive; the work is bounded by the
 * server's bit count (14 bits is about 16 thousand hashes). */
export async function solveInSlices(c: Challenge): Promise<string> {
  // `solveChallenge` is a tight loop; at this difficulty one call is a few
  // tens of milliseconds, so a single yield before it keeps the button
  // state painted without a worker.
  await new Promise((r) => setTimeout(r, 0))
  return solveChallenge(c)
}

/* ---------------------------- per-file uploads --------------------------- */

export interface UploadItem {
  key: string
  name: string
  size: number
  status: 'queued' | 'uploading' | 'done' | 'failed'
  /** Bytes sent so far as a fraction, 0 to 1, while uploading. */
  progress?: number
  uploadId?: string
  error?: string
}

export type UploadAction =
  | { type: 'add'; items: UploadItem[] }
  | { type: 'start'; key: string }
  | { type: 'progress'; key: string; fraction: number }
  | { type: 'done'; key: string; uploadId: string }
  | { type: 'fail'; key: string; error: string }
  | { type: 'retry'; key: string }
  | { type: 'remove'; key: string }

/** The list of files on the form. A failed file stays in the list with its
 * reason so it can be retried without picking it again (FFM-006 rule 9);
 * removing before submit drops it (the staged upload is cleaned later). */
export function uploadReducer(state: UploadItem[], a: UploadAction): UploadItem[] {
  switch (a.type) {
    case 'add':
      return [...state, ...a.items]
    case 'start':
      return state.map((i) =>
        i.key === a.key ? { ...i, status: 'uploading', progress: 0, error: undefined } : i,
      )
    case 'progress':
      // Only an uploading file moves, and never backwards or past 1.
      return state.map((i) =>
        i.key === a.key && i.status === 'uploading'
          ? { ...i, progress: Math.max(i.progress ?? 0, Math.min(1, Math.max(0, a.fraction))) }
          : i,
      )
    case 'done':
      return state.map((i) =>
        i.key === a.key
          ? { ...i, status: 'done', progress: 1, uploadId: a.uploadId, error: undefined }
          : i,
      )
    case 'fail':
      return state.map((i) => (i.key === a.key ? { ...i, status: 'failed', error: a.error } : i))
    case 'retry':
      return state.map((i) =>
        i.key === a.key && i.status === 'failed' ? { ...i, status: 'queued', error: undefined } : i,
      )
    case 'remove':
      return state.filter((i) => i.key !== a.key)
  }
}

/** The submit button waits for files: true while any file is not done or
 * failed-and-removed (a failed file blocks submit until retried or removed,
 * so a form is never sent without a file the person chose). */
export function uploadsBlockSubmit(items: UploadItem[]): boolean {
  return items.some((i) => i.status !== 'done')
}

/** Read a file as base64 in chunks (no giant spread into fromCharCode). */
export async function fileToBase64(file: Blob): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk)
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return btoa(binary)
}
