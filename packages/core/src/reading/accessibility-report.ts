/**
 * Accessibility report for a reading list (spec 18/07 RAX-010).
 *
 * A teacher or a learner can see, item by item, what a reading list still needs before it is fair to
 * everyone: a tagged PDF, captions on a video, a language on anything that carries text, alt text on the
 * images of an article or a book. The report is a finding per item rather than a score, because "4 of 9" tells
 * nobody which four, and the markdown is what gets shared.
 */

export type ReadingListKind = 'pdf' | 'epub' | 'article' | 'video'

export interface ReadingListItem {
  title: string
  kind: ReadingListKind
  /** A PDF with a structure tree, so a screen reader can follow it. */
  taggedPdf?: boolean
  captions?: boolean
  /** Every image in the item has alt text. */
  altText?: boolean
  /** BCP-47 tag; empty means the item never declares its language. */
  language?: string | null
}

export interface AccessibilityFinding {
  title: string
  status: 'ok' | 'needs-work'
  /** Catalog keys, so the report follows the interface language. */
  issues: string[]
}

export interface AccessibilityReport {
  findings: AccessibilityFinding[]
  okCount: number
  needsWorkCount: number
}

const ISSUE_TAGGED_PDF = 'l6.report.issue.taggedPdf'
const ISSUE_CAPTIONS = 'l6.report.issue.captions'
const ISSUE_LANGUAGE = 'l6.report.issue.language'
const ISSUE_ALT_TEXT = 'l6.report.issue.altText'

/** What one item still needs. Empty means it passes. */
export function itemIssues(item: ReadingListItem): string[] {
  const issues: string[] = []
  if (item.kind === 'pdf' && item.taggedPdf !== true) issues.push(ISSUE_TAGGED_PDF)
  if (item.kind === 'video' && item.captions !== true) issues.push(ISSUE_CAPTIONS)
  if ((item.kind === 'article' || item.kind === 'epub') && item.altText !== true) {
    issues.push(ISSUE_ALT_TEXT)
  }
  // Anything that carries text declares its language; a video without captions is covered above.
  if ((item.language ?? '').trim() === '') issues.push(ISSUE_LANGUAGE)
  return issues
}

export function accessibilityReport(items: readonly ReadingListItem[]): AccessibilityReport {
  const findings = items.map((item) => {
    const issues = itemIssues(item)
    return { title: item.title, status: issues.length === 0 ? 'ok' : 'needs-work', issues } as const
  })
  return {
    findings: findings.map((f) => ({ ...f, issues: [...f.issues] })),
    okCount: findings.filter((f) => f.status === 'ok').length,
    needsWorkCount: findings.filter((f) => f.status !== 'ok').length,
  }
}

/** The report as markdown, with the wording passed in so it can be Arabic. */
export function accessibilityReportMarkdown(
  report: AccessibilityReport,
  labels: { title: string; ok: string; needsWork: string; issues: Record<string, string> },
): string {
  const lines = [
    `# ${labels.title}`,
    '',
    `${labels.ok}: ${report.okCount}`,
    `${labels.needsWork}: ${report.needsWorkCount}`,
    '',
  ]
  for (const finding of report.findings) {
    const head = finding.status === 'ok' ? labels.ok : labels.needsWork
    lines.push(`- **${finding.title}** — ${head}`)
    for (const issue of finding.issues) lines.push(`  - ${labels.issues[issue] ?? issue}`)
  }
  return lines.join('\n')
}

export const ACCESSIBILITY_ISSUE_KEYS = {
  taggedPdf: ISSUE_TAGGED_PDF,
  captions: ISSUE_CAPTIONS,
  language: ISSUE_LANGUAGE,
  altText: ISSUE_ALT_TEXT,
} as const
