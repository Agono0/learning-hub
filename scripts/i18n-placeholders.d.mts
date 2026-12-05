/**
 * Type declarations for scripts/i18n-placeholders.mjs, the ICU-aware placeholder extraction the
 * catalog parity guard and the module tests share. Kept dependency-free so the script stays plain Node.
 */

/** The set of argument names a message interpolates, sorted. */
export function placeholders(value: string): string[]

/** Argument names two messages disagree about, as sets. */
export function placeholderDiff(
  left: string,
  right: string,
): { missingInRight: string[]; onlyInRight: string[] }
