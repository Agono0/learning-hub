/**
 * Local page health checks (spec 04.26 PGS-374): empty headings and stale dates, run on demand and
 * never editing the page. Each finding has a stable key for dismissals and a character range for
 * the jump action. Broken links need the server's link status and live in the link panel.
 */

export const HEALTH_FINDING_LIMIT = 200
export const STALE_DAYS_DEFAULT = 365

export type HealthCheck = 'empty-heading' | 'stale-date'

export interface HealthFinding {
  check: HealthCheck
  /** Stable across edits that do not touch the finding, so a dismissal sticks. */
  key: string
  /** Heading text or the date as written. */
  text: string
  from: number
  to: number
  /** Heading level, or days past the threshold. */
  detail: number
}

export interface HealthResult {
  findings: HealthFinding[]
  /** Findings past the cap, so the panel can say more exist (rule 7). */
  more: number
}

interface Line {
  text: string
  start: number
  code: boolean
}

function lines(markdown: string): Line[] {
  const out: Line[] = []
  let at = 0
  let inside = false
  for (const text of markdown.split('\n')) {
    const fence = /^\s*(```|~~~)/.test(text)
    out.push({ text, start: at, code: inside || fence })
    if (fence) inside = !inside
    at += text.length + 1
  }
  return out
}

/** Headings with no content before the next heading of the same or a higher level (rule 2). */
export function emptyHeadings(markdown: string): HealthFinding[] {
  const ls = lines(markdown).filter((l) => !l.code)
  const found: HealthFinding[] = []
  const heading = (t: string) => /^(#{1,6})\s+(.*\S)\s*#*\s*$/.exec(t)
  for (let i = 0; i < ls.length; i++) {
    const m = heading(ls[i]!.text)
    if (!m) continue
    const level = m[1]!.length
    let empty = true
    for (let j = i + 1; j < ls.length; j++) {
      const next = ls[j]!
      const h = heading(next.text)
      if (h && h[1]!.length <= level) break
      if (next.text.trim() !== '') {
        empty = false
        break
      }
    }
    if (empty)
      found.push({
        check: 'empty-heading',
        key: `empty-heading:${level}:${m[2]!.trim().toLowerCase()}`,
        text: m[2]!.trim(),
        from: ls[i]!.start,
        to: ls[i]!.start + ls[i]!.text.length,
        detail: level,
      })
  }
  return found
}

const ISO_DATE = /\b(\d{4})-(\d{2})-(\d{2})\b/g

/** ISO dates in the text (outside code) older than the threshold, default 365 days (rule 3). */
export function staleDates(
  markdown: string,
  now: number,
  thresholdDays: number = STALE_DAYS_DEFAULT,
): HealthFinding[] {
  const found: HealthFinding[] = []
  for (const line of lines(markdown)) {
    if (line.code) continue
    for (const m of line.text.matchAll(ISO_DATE)) {
      const at = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
      const valid = new Date(at)
      if (
        valid.getUTCFullYear() !== Number(m[1]) ||
        valid.getUTCMonth() !== Number(m[2]) - 1 ||
        valid.getUTCDate() !== Number(m[3])
      )
        continue
      const age = Math.floor((now - at) / 86_400_000)
      if (age <= thresholdDays) continue
      const from = line.start + (m.index ?? 0)
      found.push({
        check: 'stale-date',
        key: `stale-date:${m[0]}`,
        text: m[0],
        from,
        to: from + m[0].length,
        detail: age - thresholdDays,
      })
    }
  }
  return found
}

/** Run every local check, drop dismissed keys and cap each check at 200 findings. */
export function runHealthChecks(input: {
  markdown: string
  now: number
  staleDays?: number
  dismissed?: ReadonlySet<string>
}): Record<HealthCheck, HealthResult> {
  const cap = (list: HealthFinding[]): HealthResult => {
    const live = list.filter((f) => !input.dismissed?.has(f.key))
    return {
      findings: live.slice(0, HEALTH_FINDING_LIMIT),
      more: Math.max(0, live.length - HEALTH_FINDING_LIMIT),
    }
  }
  return {
    'empty-heading': cap(emptyHeadings(input.markdown)),
    'stale-date': cap(staleDates(input.markdown, input.now, input.staleDays)),
  }
}

/** Text for the one export the person asks for: copying the list (rule 8). */
export function healthReportText(result: Record<HealthCheck, HealthResult>): string {
  return (Object.keys(result) as HealthCheck[])
    .flatMap((check) => result[check].findings.map((f) => `${check}\t${f.text}`))
    .join('\n')
}
