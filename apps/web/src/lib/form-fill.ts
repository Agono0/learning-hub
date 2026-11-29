/**
 * Pure helpers for the published form page (FFM-006, FFM-007, FRS-005).
 * Kept out of the component so the rules run in plain node tests: how limits
 * read, which required fields are empty, what the submit body carries, how a
 * server refusal becomes a sentence, and the per-file upload list.
 */
import { solveChallenge, type Challenge, type VisibilityCondition } from '@learning-hub/core/forms'

export interface PublicField {
  id: string
  type: string
  label: string
  help: string
  required: boolean
  readOnly: boolean
  rules: {
    maxChars?: number
    min?: number
    max?: number
    maxOptions?: number
    /** FFM-005: shown only while this condition holds on the answers so far. */
    visibleWhen?: VisibilityCondition
  }
  options: { id: string; label: string }[]
}

export interface PublicUploadRules {
  maxFileBytes: number
  maxFiles: number
  acceptedMimes: string[]
}

/** "10 MB", "512 KB": decimal-free below 10 so the line stays short. */
export function formatBytes(n: number): string {
  if (n >= 1024 * 1024) {
    const v = n / (1024 * 1024)
    return `${v >= 10 ? Math.round(v) : Math.round(v * 10) / 10} MB`
  }
  if (n >= 1024) return `${Math.round(n / 1024)} KB`
  return `${n} B`
}

const MIME_LABEL: Record<string, string> = {
  'image/png': 'PNG',
  'image/jpeg': 'JPEG',
  'image/gif': 'GIF',
  'image/webp': 'WebP',
  'application/pdf': 'PDF',
}

/** The limits line printed on the field before upload (FFM-006 rule 1). */
export function describeUploadLimits(u: PublicUploadRules): string {
  const types = u.acceptedMimes.map((m) => MIME_LABEL[m] ?? m).join(', ')
  return `Up to ${u.maxFiles} ${u.maxFiles === 1 ? 'file' : 'files'}, ${formatBytes(u.maxFileBytes)} each. Accepted: ${types}.`
}

/** A server upload refusal as one plain sentence naming the limit or list. */
export function uploadRefusalMessage(detail: unknown): string {
  const d = (detail ?? {}) as { code?: string; limit?: number; accepted?: string[] }
  switch (d.code) {
    case 'too_large':
      return `This file is larger than ${formatBytes(d.limit ?? 0)}.`
    case 'too_many':
      return `You can attach at most ${d.limit} files.`
    case 'type_not_accepted':
      return `This file type is not accepted. Use ${(d.accepted ?? []).map((m) => MIME_LABEL[m] ?? m).join(', ')}.`
    case 'markup_refused':
      return 'Web page and SVG files are not accepted.'
    case 'signature_mismatch':
      return 'The file does not match its type.'
    case 'empty':
      return 'The file is empty.'
    default:
      return 'The file could not be uploaded.'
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
): { fieldId: string; message: string }[] {
  const out: { fieldId: string; message: string }[] = []
  for (const f of fields) {
    if (!visible.has(f.id) || f.readOnly || !f.required) continue
    const v = answers[f.id]
    if (f.type === 'checkbox' ? v !== true : isEmpty(v))
      out.push({ fieldId: fieldDomId(f.id), message: `${f.label} is required` })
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
  uploadId?: string
  error?: string
}

export type UploadAction =
  | { type: 'add'; items: UploadItem[] }
  | { type: 'start'; key: string }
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
        i.key === a.key ? { ...i, status: 'uploading', error: undefined } : i,
      )
    case 'done':
      return state.map((i) =>
        i.key === a.key ? { ...i, status: 'done', uploadId: a.uploadId, error: undefined } : i,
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
