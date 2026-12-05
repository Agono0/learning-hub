'use client'

/**
 * The free-recall page's saved draft: the passage, the round scores it has been through, and the
 * recall text as it is being written.
 *
 * The route behind the page is stateless by design (`server/handlers/free-recall/route.ts`: "pure
 * computation, nothing is stored"), so without this the page forgets the passage and every round
 * the moment it reloads, and the round chain the page exists to show (`nextStep`) restarts at
 * round one.
 *
 * One slot: the reader is working on one passage at a time. A different passage replaces the draft,
 * because a score measured against another passage would make the comparison a lie.
 *
 * The text is part of the draft because the recall phase is where the writing happens: a reload in
 * the middle of it used to keep the passage and the round chain and throw away the writing, which is
 * the only thing on the page that cannot be re-derived. `text` is non-empty only while the reader is
 * mid-recall, which is what lets the page put them back in that phase instead of handing them a
 * passage box and clearing the box on the next click.
 *
 * The storage key keeps its `.v1` name on purpose: the payload version below says which shape a
 * record is, and a key rename would make every draft written before the text existed unreachable
 * instead of readable.
 */
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'

export const FREE_RECALL_DRAFT_KEY = 'lh.free-recall.draft.v1'

export interface FreeRecallDraft {
  passage: string
  history: number[]
  /** The recall text as typed. Empty when the reader is not in the middle of a recall. */
  text: string
}

/** FNV-1a, 32-bit: stable across sessions, and cheap on a 30,000-character passage. */
export function passageFingerprint(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

function isScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
}

/** The saved draft, or null when there is none or it cannot be read back. */
export function readDraft(): FreeRecallDraft | null {
  const raw = readDeviceStorage(FREE_RECALL_DRAFT_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as {
      v?: unknown
      passage?: unknown
      history?: unknown
      text?: unknown
      fingerprint?: unknown
    }
    // v1 is a draft from before the recall text was part of it: still readable, text simply absent.
    if (parsed.v !== 1 && parsed.v !== 2) return null
    if (typeof parsed.passage !== 'string' || parsed.passage.trim().length === 0) return null
    // A draft whose text no longer matches its own fingerprint was edited by something other than
    // this page; its round scores would be measured against a passage that is not there.
    if (parsed.fingerprint !== passageFingerprint(parsed.passage)) return null
    const history = Array.isArray(parsed.history) ? parsed.history.filter(isScore) : []
    const text = typeof parsed.text === 'string' ? parsed.text : ''
    return { passage: parsed.passage, history, text }
  } catch {
    return null
  }
}

/** Store the draft. Returns false when the device refused the write. */
export function writeDraft(passage: string, history: number[], text: string): boolean {
  return writeDeviceStorage(
    FREE_RECALL_DRAFT_KEY,
    JSON.stringify({
      v: 2,
      passage,
      history: history.filter(isScore),
      text,
      fingerprint: passageFingerprint(passage),
    }),
  )
}
