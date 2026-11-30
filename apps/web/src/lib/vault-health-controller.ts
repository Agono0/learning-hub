/**
 * View helpers for the secrets health screen (ENC-1228 to ENC-1231).
 *
 * The check itself is in `@learning-hub/core/vault` and runs in the browser. This file parses the
 * list the person pastes in, names each reason, and counts the findings so the screen shows one
 * number instead of a wall of rows.
 */
import type { HealthGroup, HealthReason, HealthReport } from '@learning-hub/core/vault/index'

export interface ParsedLine {
  name: string
  secret: string
}

/**
 * Read "name: secret" lines, one per line. A line with no colon is refused rather than guessed at,
 * so the person sees which line the screen could not read.
 */
export function parseLines(text: string): { items: ParsedLine[]; bad: number[] } {
  const items: ParsedLine[] = []
  const bad: number[] = []
  text.split('\n').forEach((raw, index) => {
    const line = raw.trim()
    if (!line) return
    const at = line.indexOf(':')
    if (at <= 0 || !line.slice(at + 1).trim()) {
      bad.push(index + 1)
      return
    }
    items.push({ name: line.slice(0, at).trim(), secret: line.slice(at + 1).trim() })
  })
  return { items, bad }
}

export function reasonKey(reason: HealthReason): string {
  return `health.reason.${reason}`
}

export function reasonTone(reason: HealthReason): 'danger' | 'warning' | 'neutral' {
  if (reason === 'reused' || reason === 'common') return 'danger'
  if (reason === 'old') return 'warning'
  return 'neutral'
}

/** The three counts the header shows. */
export function summary(report: HealthReport | null): {
  reused: number
  weak: number
  old: number
} {
  if (!report) return { reused: 0, weak: 0, old: 0 }
  return {
    reused: new Set(report.flags.filter((f) => f.reason === 'reused').map((f) => f.groupKey)).size,
    weak: report.flags.filter(
      (f) => f.reason === 'short' || f.reason === 'common' || f.reason === 'pattern',
    ).length,
    old: report.flags.filter((f) => f.reason === 'old').length,
  }
}

/** The names in a group, as one line. */
export function groupNames(group: HealthGroup): string {
  return group.names.join(', ')
}

/** Whether the report has anything to show at all. */
export function isClean(report: HealthReport | null): boolean {
  return !!report && report.flags.length === 0
}
