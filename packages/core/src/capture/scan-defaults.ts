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
