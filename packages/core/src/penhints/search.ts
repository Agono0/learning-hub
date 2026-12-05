/**
 * HNG-004: handwritten notes are searchable through on-device OCR text, with a
 * confidence floor so a guess is not offered as a match, and a manual text
 * overlay that wins over the OCR when the reader has corrected it.
 */
import { normalizeArabic } from '../i18n/arabic-text'

export interface HandwrittenNote {
  id: string
  /** Text recognised on the device. */
  ocrText: string
  /** 0 to 1. */
  confidence: number
  /** What the reader typed over it, when they did. */
  manualText?: string
}

export interface HandwritingHit {
  noteId: string
  matchedIn: 'manual' | 'ocr'
  confidence: number
}

const DEFAULT_MIN_CONFIDENCE = 0.5

function fold(text: string): string {
  return normalizeArabic(text, {
    stripMarks: true,
    foldAlef: true,
    foldYa: true,
    foldTaMarbuta: true,
  })
    .toLowerCase()
    .trim()
}

export function searchHandwriting(
  notes: HandwrittenNote[],
  query: string,
  minConfidence = DEFAULT_MIN_CONFIDENCE,
): HandwritingHit[] {
  const needle = fold(query)
  if (!needle) return []
  const hits: HandwritingHit[] = []
  for (const note of notes) {
    if (note.manualText !== undefined && fold(note.manualText).includes(needle)) {
      hits.push({ noteId: note.id, matchedIn: 'manual', confidence: 1 })
      continue
    }
    if (note.confidence >= minConfidence && fold(note.ocrText).includes(needle)) {
      hits.push({ noteId: note.id, matchedIn: 'ocr', confidence: note.confidence })
    }
  }
  return hits.sort((a, b) => b.confidence - a.confidence)
}

/** Rule 4: the reader's own text replaces the recognised text for that note. */
export function setManualText(
  notes: HandwrittenNote[],
  noteId: string,
  text: string,
): HandwrittenNote[] {
  return notes.map((n) => (n.id === noteId ? { ...n, manualText: text } : n))
}
