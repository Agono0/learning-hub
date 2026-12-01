/**
 * Support scripts versioned with the app (spec 27.15, ENC-148).
 *
 * A script is keyed by an error code name, so a code change and its script change
 * ship together, and a test fails on an orphan script or a code without a script.
 */

export const SUPPORT_SCRIPT_VERSION = 1

export const SUPPORT_ERROR_CODES = [
  'locked',
  'wrong_key',
  'corrupt',
  'unsupported_version',
  'missing_device_key',
  'quota',
  'no_key_no_code',
] as const

export type SupportErrorCode = (typeof SUPPORT_ERROR_CODES)[number]

export interface SupportScript {
  code: SupportErrorCode
  /** The i18n key of the text a person is shown. */
  textKey: string
  /** The internal checklist a support person follows. */
  checklist: readonly string[]
  version: number
}

export const SUPPORT_SCRIPTS: readonly SupportScript[] = [
  {
    code: 'locked',
    textKey: 'support.script.locked',
    checklist: ['say it is not a fault', 'ask for the next unlock attempt'],
    version: SUPPORT_SCRIPT_VERSION,
  },
  {
    code: 'wrong_key',
    textKey: 'support.script.wrongKey',
    checklist: ['guide to the recovery key', 'check for a second device'],
    version: SUPPORT_SCRIPT_VERSION,
  },
  {
    code: 'corrupt',
    textKey: 'support.script.corrupt',
    checklist: ['ask about a restore or an interrupted write', 'offer the reset path'],
    version: SUPPORT_SCRIPT_VERSION,
  },
  {
    code: 'unsupported_version',
    textKey: 'support.script.unsupportedVersion',
    checklist: ['ask the person to update the app', 'do not reset'],
    version: SUPPORT_SCRIPT_VERSION,
  },
  {
    code: 'missing_device_key',
    textKey: 'support.script.missingDeviceKey',
    checklist: ['offer an approved join', 'offer the recovery key path'],
    version: SUPPORT_SCRIPT_VERSION,
  },
  {
    code: 'quota',
    textKey: 'support.script.quota',
    checklist: ['say it is not an unlock fault', 'point at the storage settings'],
    version: SUPPORT_SCRIPT_VERSION,
  },
  {
    code: 'no_key_no_code',
    textKey: 'support.script.noKeyNoCode',
    checklist: ['state plainly that the contents cannot be recovered', 'offer the reset'],
    version: SUPPORT_SCRIPT_VERSION,
  },
]

/** ENC-148: the script for a code, and the version the console shows. */
export function scriptFor(code: string): SupportScript | null {
  return SUPPORT_SCRIPTS.find((s) => s.code === code) ?? null
}

/** ENC-148 rule 2 and rule 6: a code with no script, or a script with no code. */
export function scriptCoverage(): { codesWithoutAScript: string[]; orphanScripts: string[] } {
  const scripted = new Set(SUPPORT_SCRIPTS.map((s) => s.code))
  const codes = new Set<string>(SUPPORT_ERROR_CODES)
  return {
    codesWithoutAScript: SUPPORT_ERROR_CODES.filter((c) => !scripted.has(c)),
    orphanScripts: SUPPORT_SCRIPTS.filter((s) => !codes.has(s.code)).map((s) => s.code),
  }
}
