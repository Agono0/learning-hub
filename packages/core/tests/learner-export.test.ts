/** The learner export document (LMS-203, LMS-204): stated format, stated exclusions, safe text. */
import { describe, expect, it } from 'vitest'
import {
  EXPORT_EXCLUSIONS,
  exportFileName,
  renderLearnerExport,
  type ExportCourse,
} from '../src/courses/learner-export'
import { createTranslator } from '../src/i18n/index'
const en = createTranslator('en').t

const at = Date.UTC(2026, 11, 1)
const course = (over: Partial<ExportCourse> = {}): ExportCourse => ({
  courseTitle: 'Drawing',
  enrolment: 'active',
  expired: false,
  certificate: { code: 'ABCD234567', issuedAt: '2026-05-01T00:00:00.000Z' },
  submissions: [
    {
      assignmentTitle: 'Still life',
      reference: 'REF1',
      versionNo: 2,
      submittedAt: at,
      text: 'my work',
      files: [{ name: 'a.png', bytes: 10 }],
      removedFromCourse: true,
      feedback: { total: 8, overallNote: 'Good', releasedAt: at },
      corrections: [{ previousTotal: 7, newTotal: 8, reason: 'rubric', at }],
    },
  ],
  ...over,
})

describe('renderLearnerExport', () => {
  it('states the format, the copy note and every exclusion inside the file', () => {
    const md = renderLearnerExport({ generatedAt: at, courses: [course()] })
    expect(md).toContain('Markdown')
    expect(md).toContain('This is a copy')
    for (const e of EXPORT_EXCLUSIONS) expect(md).toContain(e.what)
    expect(md).toContain('2026-12-01')
  })

  it('holds the own work, released feedback, correction, certificate and removed-view note', () => {
    const md = renderLearnerExport({ generatedAt: at, courses: [course()] })
    for (const s of ['my work', 'mark 8', 'Good', 'from 7 to 8', 'ABCD234567', 'removed this']) {
      expect(md).toContain(s)
    }
    expect(md).toContain('a.png (10 bytes)')
  })

  it('says feedback is not released when there is none, and shows no mark', () => {
    const c = course()
    c.submissions[0]!.feedback = null
    c.submissions[0]!.corrections = []
    const md = renderLearnerExport({ generatedAt: at, courses: [c] })
    // The export writes its own sentence; the review UI's catalog key is not used here.
    expect(md).toContain('No feedback has been released for this submission.')
    expect(md).not.toContain('mark 8')
  })

  it('lists an expired course without any of its work', () => {
    const md = renderLearnerExport({
      generatedAt: at,
      courses: [course({ expired: true, submissions: [], certificate: null })],
    })
    expect(md).toContain('record window for this course is over')
    expect(md).not.toContain('my work')
  })

  it("cannot be broken out of by backticks in the learner's own text", () => {
    const c = course()
    c.submissions[0]!.text = 'a\n```\n# injected heading\n```'
    const md = renderLearnerExport({ generatedAt: at, courses: [c] })
    expect(md).toContain('````text')
  })

  it('handles no courses and builds a safe file name', () => {
    expect(renderLearnerExport({ generatedAt: at, courses: [] })).toContain('no courses on record')
    expect(exportFileName(at)).toBe('learning-hub-my-record-2026-12-01.md')
  })
})
