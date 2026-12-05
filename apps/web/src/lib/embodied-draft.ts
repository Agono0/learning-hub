'use client'

/**
 * The embodied-learning studio's saved draft: the scenario the reader opened, the tab they were on,
 * the text they wrote and the reports the engine returned for it.
 *
 * `/api/embodied-learning` is stateless by design: every action is pure computation and nothing is
 * written (`apps/web/src/server/handlers/embodied-learning/route.ts`). So the studio's state is the
 * only copy, and a reload used to throw away the plan check, the mismatch report and the enactment
 * score the reader had just been given.
 *
 * Same shape as `free-recall-draft.ts`: one slot, a version, and a null return for anything that
 * cannot be read back, so a corrupt payload costs the reader their draft rather than the page.
 */
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'

export const EMBODIED_DRAFT_KEY = 'lh.embodied-learning.draft.v1'

export type EmbodiedTab = 'scenarios' | 'ground' | 'gesture' | 'mismatch' | 'fade' | 'enact'

const TABS: readonly EmbodiedTab[] = ['scenarios', 'ground', 'gesture', 'mismatch', 'fade', 'enact']

export interface EmbodiedDraft {
  scenario: unknown | null
  tab: EmbodiedTab
  elementsText: string
  planReport: unknown | null
  mismatchText: string
  mismatchReport: unknown | null
  enactedHits: string
  enactedTotal: string
  verbalHits: string
  verbalTotal: string
  enactmentReport: unknown | null
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** The saved draft, or null when there is none or it cannot be read back. */
export function readEmbodiedDraft(): EmbodiedDraft | null {
  const raw = readDeviceStorage(EMBODIED_DRAFT_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<EmbodiedDraft> & { v?: unknown }
    if (parsed.v !== 1) return null
    const tab = TABS.includes(parsed.tab as EmbodiedTab) ? (parsed.tab as EmbodiedTab) : 'scenarios'
    return {
      scenario: parsed.scenario ?? null,
      tab,
      elementsText: text(parsed.elementsText),
      planReport: parsed.planReport ?? null,
      mismatchText: text(parsed.mismatchText),
      mismatchReport: parsed.mismatchReport ?? null,
      enactedHits: text(parsed.enactedHits) || '0',
      enactedTotal: text(parsed.enactedTotal) || '0',
      verbalHits: text(parsed.verbalHits) || '0',
      verbalTotal: text(parsed.verbalTotal) || '0',
      enactmentReport: parsed.enactmentReport ?? null,
    }
  } catch {
    return null
  }
}

/** Store the draft. Returns false when the device refused the write. */
export function writeEmbodiedDraft(draft: Omit<EmbodiedDraft, never>): boolean {
  return writeDeviceStorage(EMBODIED_DRAFT_KEY, JSON.stringify({ v: 1, ...draft }))
}
