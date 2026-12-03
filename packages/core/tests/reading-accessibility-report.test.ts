/** Accessibility report for a reading list (spec 18/07 RAX-010). */
import { describe, expect, it } from 'vitest'
import {
  ACCESSIBILITY_ISSUE_KEYS,
  accessibilityReport,
  accessibilityReportMarkdown,
  itemIssues,
} from '../src/reading/accessibility-report'

describe('item findings', () => {
  it('passes a complete item', () => {
    expect(itemIssues({ title: 'A', kind: 'pdf', taggedPdf: true, language: 'en' })).toEqual([])
  })

  it('names an untagged PDF', () => {
    expect(itemIssues({ title: 'A', kind: 'pdf', language: 'en' })).toEqual([
      ACCESSIBILITY_ISSUE_KEYS.taggedPdf,
    ])
  })

  it('names missing captions on a video and a missing language on anything', () => {
    expect(itemIssues({ title: 'V', kind: 'video', language: 'ar' })).toEqual([
      ACCESSIBILITY_ISSUE_KEYS.captions,
    ])
    expect(itemIssues({ title: 'V', kind: 'video', captions: true })).toEqual([
      ACCESSIBILITY_ISSUE_KEYS.language,
    ])
  })

  it('asks for alt text only where images live', () => {
    expect(itemIssues({ title: 'A', kind: 'article', language: 'en' })).toEqual([
      ACCESSIBILITY_ISSUE_KEYS.altText,
    ])
    expect(itemIssues({ title: 'P', kind: 'pdf', taggedPdf: true, language: 'en' })).toEqual([])
  })
})

describe('the report', () => {
  const items = [
    { title: 'Good PDF', kind: 'pdf' as const, taggedPdf: true, language: 'en' },
    { title: 'Untagged PDF', kind: 'pdf' as const, language: 'en' },
    { title: 'Talk', kind: 'video' as const, language: 'en' },
  ]

  it('counts what passes and what needs work', () => {
    const report = accessibilityReport(items)
    expect(report.okCount).toBe(1)
    expect(report.needsWorkCount).toBe(2)
    expect(report.findings[1]?.status).toBe('needs-work')
  })

  it('writes a markdown report with one finding per item', () => {
    const md = accessibilityReportMarkdown(accessibilityReport(items), {
      title: 'Reading list',
      ok: 'Ready',
      needsWork: 'Needs work',
      issues: { [ACCESSIBILITY_ISSUE_KEYS.captions]: 'No captions' },
    })
    expect(md).toContain('Ready: 1')
    expect(md).toContain('Needs work: 2')
    expect(md).toContain('**Talk** — Needs work')
    expect(md).toContain('  - No captions')
  })
})
