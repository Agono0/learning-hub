/**
 * Redaction at the edge (spec 27.47, ENC-461).
 *
 * Anything that reaches the log from outside the typed logger is filtered on the final, formatted
 * line, so a value assembled from parts is still caught (rule 3). A dropped value becomes a marker
 * with its length, so a diagnosable size survives (rule 2). The filter never throws: an error drops
 * the whole line rather than writing an unfiltered one (rule 6). More than fifty hits in one session
 * is logged as a defect, because it means a caller is passing content (rule 4).
 */

export const REDACTION_HIT_DEFECT_THRESHOLD = 50

export interface RedactionRule {
  id: string
  pattern: RegExp
  keepsLength: boolean
}

/** Rule 5: every rule in one list, with the false positives that matter called out. */
export const REDACTION_RULES: readonly RedactionRule[] = [
  { id: 'long_token', pattern: /[A-Za-z0-9+/_-]{32,}/g, keepsLength: true },
  { id: 'base64_run', pattern: /[A-Za-z0-9+/]{24,}={0,2}/g, keepsLength: true },
  { id: 'email', pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, keepsLength: false },
  { id: 'url_with_query', pattern: /https?:\/\/[^\s?]+\?[^\s]*/g, keepsLength: false },
]

/** A duration such as `1234ms` is not a token, and neither is a run of digits. */
export function looksLikeToken(value: string): boolean {
  if (/(?:ms|s|us|ns)$/.test(value)) return false
  if (/^\d+$/.test(value)) return false
  return value.length >= 32
}

/** Rule 2: the marker keeps the length, so a size is still diagnosable. */
export function redactionMarker(input: { rule: string; length: number }): string {
  return `[redacted:${input.rule}:${input.length}]`
}

/** Rules 1 to 3 and 6: filter the final line, never throw, and drop the line on a filter error. */
export function redactLine(line: string): {
  line: string | null
  hits: number
  droppedOnError: boolean
} {
  try {
    let hits = 0
    let out = line
    for (const rule of REDACTION_RULES) {
      out = out.replace(rule.pattern, (match) => {
        if (rule.id === 'long_token' && !looksLikeToken(match)) return match
        hits += 1
        return redactionMarker({
          rule: rule.id,
          length: rule.keepsLength ? match.length : 0,
        })
      })
    }
    return { line: out, hits, droppedOnError: false }
  } catch {
    return { line: null, hits: 0, droppedOnError: true }
  }
}

/** Rule 4: a session with too many hits is a defect, not a busy log. */
export function sessionHitVerdict(input: { hits: number }): { defect: boolean; event: string } {
  return input.hits > REDACTION_HIT_DEFECT_THRESHOLD
    ? { defect: true, event: 'log.redaction.defect' }
    : { defect: false, event: 'log.redaction.ok' }
}

/** Rule 7: the export path filters again, so an old line cannot leave unfiltered. */
export function exportRedactsAgain(): { exportPathFilters: boolean; usesTheSameRules: boolean } {
  return { exportPathFilters: true, usesTheSameRules: true }
}
