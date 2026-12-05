'use client'

/**
 * The create-a-course page's pasted text: the AI's reply the reader pasted or dropped, and the file
 * name it came from (#2602).
 *
 * The page puts two tabs over one job - "Create with AI" and "Import a file" - and each tab mounted
 * its own `ImportPanel`, so switching tabs unmounted the panel and the paste went with it. The paste
 * is the expensive part of the flow: it is a whole course written by an AI, and losing it costs the
 * reader a second generation. A reload lost it the same way.
 *
 * One slot: the reader imports one course at a time, and a different paste replaces the draft.
 *
 * What is deliberately not stored: the dry-run preview. It is the server's answer about one exact
 * text, and a preview read back against an edited paste would describe a course that is not there.
 * The reader presses "Check course" again instead, which is one click and always true.
 */
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'

export const COURSE_IMPORT_DRAFT_KEY = 'lh.courses.new.import-draft.v1'

/** A ceiling on the draft: a course in JSON, YAML or Markdown is far under it, and the device is
 *  not a dump. Past it the draft is not stored, and the page keeps working from memory. */
export const COURSE_IMPORT_DRAFT_MAX = 2_000_000

export interface CourseImportDraft {
  text: string
  filename?: string
}

/** The stored draft, parsed; null when there is none, it is another version, or it is unusable. */
export function parseImportDraft(raw: string | null): CourseImportDraft | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as { v?: unknown; text?: unknown; filename?: unknown }
    if (parsed.v !== 1) return null
    if (typeof parsed.text !== 'string' || parsed.text.trim().length === 0) return null
    if (parsed.text.length > COURSE_IMPORT_DRAFT_MAX) return null
    const filename =
      typeof parsed.filename === 'string' && parsed.filename.trim().length > 0
        ? parsed.filename
        : undefined
    return filename ? { text: parsed.text, filename } : { text: parsed.text }
  } catch {
    return null
  }
}

/** The saved draft, or null when there is none or the device refused the read. */
export function readImportDraft(): CourseImportDraft | null {
  return parseImportDraft(readDeviceStorage(COURSE_IMPORT_DRAFT_KEY))
}

/** Store the draft. Returns false when the device refused the write. An empty box clears it. */
export function writeImportDraft(draft: CourseImportDraft): boolean {
  if (draft.text.trim().length === 0) return clearImportDraft()
  if (draft.text.length > COURSE_IMPORT_DRAFT_MAX) return false
  return writeDeviceStorage(
    COURSE_IMPORT_DRAFT_KEY,
    JSON.stringify({ v: 1, text: draft.text, filename: draft.filename }),
  )
}

/** Forget the draft: after an import landed, and when the reader empties the box. */
export function clearImportDraft(): boolean {
  return writeDeviceStorage(COURSE_IMPORT_DRAFT_KEY, '')
}
