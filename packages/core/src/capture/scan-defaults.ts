/**
 * OCR language and scan defaults (spec 17.07, CST-006).
 *
 * Language order matters: the first is tried first and mixed detection follows. Handwriting is off by
 * default and says its quality is lower. Keeping the image is on by default and cannot be turned off
 * for handwriting. A language pack that is not installed offers an install action with its size, and
 * a change applies to new scans only.
 */

export interface LanguageChoice {
  code: string
  installed: boolean
  packBytes: number
  /**
   * The language's own name for itself, written in its own script. A pack row names the language a
   * person is installing, so a language the catalog has no display name for still reads as itself
   * rather than as a code.
   */
  endonym?: string
}

/** The first language is tried first, then mixed detection (rule 1). */
export function tryOrder(languages: string[]): { order: string[]; mixed: true } {
  return { order: [...languages], mixed: true }
}

/** Handwriting is off by default and says so (rule 2). */
export function handwritingDefault(): { enabled: false; qualityNote: string } {
  return { enabled: false, qualityNote: 'capture.settings.handwritingLowerQuality' }
}

/** Keeping the image is on by default and locked on for handwriting (rule 3). */
export function keepImageDefault(mode: 'printed' | 'handwriting'): {
  keep: true
  canTurnOff: boolean
} {
  return { keep: true, canTurnOff: mode === 'printed' }
}

/** A missing language pack offers an install with its size (rule 4). */
export function missingPack(choice: LanguageChoice): {
  offersInstall: boolean
  bytes: number
  template: string | null
} {
  if (choice.installed) return { offersInstall: false, bytes: 0, template: null }
  return { offersInstall: true, bytes: choice.packBytes, template: 'capture.settings.installPack' }
}

/** A change applies to new scans only (rule 5). */
export function appliesTo(changedAt: number, scanStartedAt: number): 'new-scans' | 'blocked' {
  return changedAt <= scanStartedAt ? 'blocked' : 'new-scans'
}

/** The registry ids the Scanning section writes and the camera panel reads (CAP-17). */
export const SCAN_SETTING_IDS = {
  languages: 'capture.scan.languages',
  handwriting: 'capture.scan.handwriting',
  keepImage: 'capture.scan.keep-image',
} as const

/** The languages a scan can be ordered by. Mixed detection is not listed: it always follows. */
export const SCAN_LANGUAGES = ['ar', 'en'] as const
export type ScanLanguage = (typeof SCAN_LANGUAGES)[number]

/**
 * Language packs, with the size each one downloads. A pack that is not installed shows an install
 * offer with this size (rule 4). Sizes are the tessdata "fast" model sizes; nothing downloads a
 * pack yet, so every pack is installed until an installer reports otherwise.
 */
export const LANGUAGE_PACKS: Record<ScanLanguage, LanguageChoice> = {
  ar: { code: 'ar', installed: true, packBytes: 1_400_000, endonym: 'العربية' },
  en: { code: 'en', installed: true, packBytes: 4_100_000, endonym: 'English' },
}

/** A stored list reduced to known languages, once each, in the stored order. */
export function normalizeLanguages(raw: unknown): ScanLanguage[] {
  if (!Array.isArray(raw)) return []
  const seen: ScanLanguage[] = []
  for (const item of raw)
    if (
      (SCAN_LANGUAGES as readonly unknown[]).includes(item) &&
      !seen.includes(item as ScanLanguage)
    )
      seen.push(item as ScanLanguage)
  return seen
}

/** The list with one language added at the end (ignored when it is already there). */
export function addLanguage(list: ScanLanguage[], code: ScanLanguage): ScanLanguage[] {
  return list.includes(code) ? [...list] : [...list, code]
}

export function removeLanguage(list: ScanLanguage[], code: ScanLanguage): ScanLanguage[] {
  return list.filter((item) => item !== code)
}

/** One language moved by `delta` places, clamped to the ends. */
export function moveLanguage(
  list: ScanLanguage[],
  code: ScanLanguage,
  delta: number,
): ScanLanguage[] {
  const from = list.indexOf(code)
  if (from < 0) return [...list]
  const to = Math.min(list.length - 1, Math.max(0, from + delta))
  const next = [...list]
  next.splice(from, 1)
  next.splice(to, 0, code)
  return next
}

export interface ScanDefaults {
  /** What a new scan opens with: the first listed language, else mixed detection. */
  language: ScanLanguage | 'mixed'
  order: ScanLanguage[]
  handwriting: boolean
  /** Whether the image is kept: always for handwriting. */
  keepImage: boolean
  keepLocked: boolean
  /** Message key of the quality note, shown while handwriting is on. */
  qualityNote: string | null
}

/** The stored values turned into what a new scan starts with, through the rules above. */
export function resolveScanDefaults(stored: {
  languages: unknown
  handwriting: boolean
  keepImage: boolean
}): ScanDefaults {
  const order = normalizeLanguages(stored.languages)
  const { order: tried } = tryOrder(order)
  const handwriting = stored.handwriting
  const keep = keepImageDefault(handwriting ? 'handwriting' : 'printed')
  return {
    language: (tried[0] as ScanLanguage | undefined) ?? 'mixed',
    order,
    handwriting,
    keepImage: keep.canTurnOff ? stored.keepImage : keep.keep,
    keepLocked: !keep.canTurnOff,
    qualityNote: handwriting ? handwritingDefault().qualityNote : null,
  }
}
