'use client'

/**
 * The free-recall page's saved draft: the passage and the round scores it has been through.
 *
 * The route behind the page is stateless by design (`server/handlers/free-recall/route.ts`: "pure
 * computation, nothing is stored"), so without this the page forgets the passage and every round
 * the moment it reloads, and the round chain the page exists to show (`nextStep`) restarts at
 * round one.
 *
 * One slot: the reader is working on one passage at a time. A different passage replaces the draft,
 * because a score measured against another passage would make the comparison a lie.
 */
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'

export const FREE_RECALL_DRAFT_KEY = 'lh.free-recall.draft.v1'

export interface FreeRecallDraft {
  passage: string
  history: number[]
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
      fingerprint?: unknown
    }
    if (parsed.v !== 1) return null
    if (typeof parsed.passage !== 'string' || parsed.passage.trim().length === 0) return null
    // A draft whose text no longer matches its own fingerprint was edited by something other than
    // this page; its round scores would be measured against a passage that is not there.
    if (parsed.fingerprint !== passageFingerprint(parsed.passage)) return null
    const history = Array.isArray(parsed.history) ? parsed.history.filter(isScore) : []
    return { passage: parsed.passage, history }
  } catch {
    return null
  }
}

/** Store the draft. Returns false when the device refused the write. */
export function writeDraft(passage: string, history: number[]): boolean {
  return writeDeviceStorage(
    FREE_RECALL_DRAFT_KEY,
    JSON.stringify({
      v: 1,
      passage,
      history: history.filter(isScore),
      fingerprint: passageFingerprint(passage),
    }),
  )
}
