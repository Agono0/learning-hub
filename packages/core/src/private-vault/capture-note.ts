/**
 * What screen capture protection does not cover (ENC-093), and the print rule (ENC-095).
 *
 * The six limits are stated in the vault itself, in the same words in both languages, and
 * nothing in the note claims capture is impossible: a photograph of the screen defeats any
 * in-app block, so a promise would be false.
 */
export const CAPTURE_LIMIT_IDS = [
  'photo',
  'camera',
  'accessibility',
  'root',
  'debugger',
  'extension',
] as const

export type CaptureLimit = (typeof CAPTURE_LIMIT_IDS)[number]

/** Message key for one limit, in the lane catalog. */
export function captureLimitKey(limit: CaptureLimit): string {
  return `privatevault.capture.limit.${CAPTURE_LIMIT_IDS.indexOf(limit) + 1}`
}

/** Every limit key, in the order the note renders them (the same order in Arabic). */
export function captureLimitKeys(): string[] {
  return CAPTURE_LIMIT_IDS.map(captureLimitKey)
}

/**
 * Whether a value may be printed. It never may: the print path masks vault values, and the
 * documented way to get a copy is the reveal then the copy button (ENC-094).
 */
export function canPrintVaultValue(): boolean {
  return false
}

/** The attribute the print stylesheet uses to mask a revealed value (ENC-095 rule 4). */
export const PRINT_MASK_ATTRIBUTE = 'data-vault-secret'

/** True while the print rule has to mask, which is whenever the vault is open. */
export function printMaskApplies(status: 'none' | 'locked' | 'unlocked'): boolean {
  return status === 'unlocked'
}
