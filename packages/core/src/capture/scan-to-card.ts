/**
 * A scan turned into cards or clozes (spec 17.05, OCR-005).
 *
 * The candidates come from the reading pipeline's own extractor, reused rather than reimplemented, so
 * a sentence that is worth a card from a page is worth a card from a photo. Ten candidates per page,
 * each accepted one keeping its image region, a cloze keeping the whole sentence, and a rejection
 * that lasts for this page only.
 */

import { extractHighlightCandidates } from '../reading'

export const SCAN_CANDIDATES_MAX = 10

export interface ScanCandidate {
  id: string
  sentence: string
  pageId: string
}

/** The page's candidates, capped, from the shared extractor (rules 1 and 2). */
export function scanCandidates(text: string, pageId: string): ScanCandidate[] {
  return extractHighlightCandidates(text, SCAN_CANDIDATES_MAX).map((sentence, index) => ({
    id: `${pageId}-c${index + 1}`,
    sentence,
    pageId,
  }))
}

/** An accepted candidate keeps the image region it came from (rule 3). */
export function acceptCandidate(
  candidate: ScanCandidate,
  region: { x: number; y: number; width: number; height: number },
): { front: string; source: 'scan'; pageId: string; region: typeof region } {
  return { front: candidate.sentence, source: 'scan', pageId: candidate.pageId, region }
}

/** A cloze from a scan keeps the full sentence as context (rule 4). */
export function clozeFromScan(
  candidate: ScanCandidate,
  blank: string,
): { front: string; back: string; sentence: string } {
  const front = candidate.sentence.replace(blank, '[...]')
  return { front, back: blank, sentence: candidate.sentence }
}

/** Rejecting a candidate removes it for this page only (rule 5). */
export function rejectCandidate(
  candidates: ScanCandidate[],
  rejectedId: string,
): { remaining: ScanCandidate[]; pageOnly: true } {
  return {
    remaining: candidates.filter((candidate) => candidate.id !== rejectedId),
    pageOnly: true,
  }
}
