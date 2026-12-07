/**
 * Type declarations for scripts/plural-rules.mjs, the count-message rules the plural-form gate and
 * the catalog tests share. Kept dependency-free so the script stays plain Node.
 */

/** Argument names that carry a number a reader counts. */
export declare const COUNT_ARGS: Set<string>

/** The arguments a message interpolates, and the ICU block kind each one selects on. */
export declare function analyse(message: string): { args: string[]; blocks: Map<string, string> }

/** Findings for one value, before the allowlist and the baseline. */
export declare function scanValue(
  key: string,
  ar: unknown,
  en: unknown,
): Array<{ key: string; arg: string; why: string }>
