/**
 * Deterministic time and randomness in tests (spec 22.12, REL-1406).
 *
 * Most flakes start at a real clock or an unseeded random, so the scan fails a test file that reads
 * either directly (rule 2). Tests use one fake clock helper and one seeded random helper, both in
 * `packages/core/tests/support` (rule 1). An opt out is an allowance with a written reason, and the
 * allowance list is capped so it cannot grow into the normal way of doing things (rule 3). The zone
 * tests run in is pinned, so a developer's machine zone cannot change a result (rule 4).
 *
 * The scan is pure: it takes file text and returns violations, so it can be tested against fixtures
 * and run by the static job without reading the repository itself.
 */

/** Rule 4: one zone for the suite. A test that needs another sets it explicitly. */
export const PINNED_TEST_TIME_ZONE = 'UTC'

/** Rule 3: the allowance list is capped, so it stays an exception list. */
export const MAX_CLOCK_ALLOWANCES = 25
export const MIN_ALLOWANCE_REASON = 10

export interface ClockAllowance {
  readonly file: string
  readonly reason: string
}

export type ViolationKind = 'real-clock' | 'unseeded-random'

export interface ScanViolation {
  readonly file: string
  readonly line: number
  readonly kind: ViolationKind
  readonly call: string
}

export interface ScanResult {
  readonly violations: readonly ScanViolation[]
  /** Allowances that name a scanned file and carry a real reason. */
  readonly honoured: readonly ClockAllowance[]
  /** Allowances refused because the reason is too short or the file was not scanned. */
  readonly refused: readonly ClockAllowance[]
  /** True when the list is over the cap, which fails the scan whatever the files say. */
  readonly overCap: boolean
}

const PATTERNS: readonly { kind: ViolationKind; call: string; test: RegExp }[] = [
  { kind: 'real-clock', call: 'Date.now', test: /\bDate\s*\.\s*now\s*\(/ },
  { kind: 'real-clock', call: 'new Date()', test: /\bnew\s+Date\s*\(\s*\)/ },
  { kind: 'real-clock', call: 'performance.now', test: /\bperformance\s*\.\s*now\s*\(/ },
  { kind: 'unseeded-random', call: 'Math.random', test: /\bMath\s*\.\s*random\s*\(/ },
]

/** A comment that says the call is deliberate is still a violation; only an allowance excuses it. */
export function scanDeterminism(
  files: readonly { readonly file: string; readonly text: string }[],
  allowances: readonly ClockAllowance[] = [],
): ScanResult {
  const allowedFiles = new Set(
    allowances
      .filter((entry) => entry.reason.trim().length >= MIN_ALLOWANCE_REASON)
      .map((entry) => entry.file),
  )
  const scanned = new Set(files.map((entry) => entry.file))

  const violations: ScanViolation[] = []
  for (const entry of files) {
    if (allowedFiles.has(entry.file)) continue
    const lines = entry.text.split('\n')
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index] ?? ''
      for (const pattern of PATTERNS) {
        if (pattern.test.test(line)) {
          violations.push({
            file: entry.file,
            line: index + 1,
            kind: pattern.kind,
            call: pattern.call,
          })
        }
      }
    }
  }

  const honoured = allowances.filter(
    (entry) => entry.reason.trim().length >= MIN_ALLOWANCE_REASON && scanned.has(entry.file),
  )
  const refused = allowances.filter((entry) => !honoured.includes(entry))

  return { violations, honoured, refused, overCap: allowances.length > MAX_CLOCK_ALLOWANCES }
}

/** Rule 6: the count of real-clock exceptions is reported, not left implicit. */
export function determinismSummary(result: ScanResult): {
  readonly violations: number
  readonly exceptions: number
  readonly refused: number
  readonly pinnedZone: string
  readonly passes: boolean
} {
  return {
    violations: result.violations.length,
    exceptions: result.honoured.length,
    refused: result.refused.length,
    pinnedZone: PINNED_TEST_TIME_ZONE,
    passes: result.violations.length === 0 && !result.overCap,
  }
}
