/**
 * The learner course page leads with the learner's content. Staff panels sit behind "Course tools"
 * and mount only when it opens, so a learner neither scrolls past them nor pays for their requests.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(join(__dirname, '..', 'app', 'courses', 'course', 'page.tsx'), 'utf8')
const at = (needle: string) => {
  const i = src.indexOf(needle)
  expect(i, needle).toBeGreaterThan(-1)
  return i
}

const STAFF = [
  'CourseOutlinePanel courseId',
  'CourseBankPinPanel courseId',
  'PassMarkPanel courseId',
  'CompletionAuditPanel courseId',
  'CourseLifecyclePanel courseId',
  'AuthoringLogSection courseId',
  "t.t('cls.course.manage')",
]
const LEARNER = [
  'CourseEnrolmentPanel courseId',
  'CourseAnnouncementsPanel courseId',
  'ExamAttemptsPanel courseId',
  'CertificatePanel courseId',
  'RecertificationPanel locale',
  'LearnerRecordPanel courseId',
  'LearnerExportPanel locale',
]

describe('course page layout', () => {
  it('puts the syllabus before everything below the hero', () => {
    const syllabus = at("aria-label={t.t('cls.course.syllabus')}")
    for (const n of ["t.t('cls.course.about')", '<CourseTeachingSystemPanel', ...LEARNER, ...STAFF])
      expect(syllabus, n).toBeLessThan(at(n))
  })
  it('keeps every staff panel inside the tools disclosure and every learner panel outside', () => {
    const open = at('data-testid="course-tools"')
    for (const n of STAFF) expect(at(n), n).toBeGreaterThan(open)
    for (const n of LEARNER) expect(at(n), n).toBeLessThan(open)
  })
  it('mounts the staff panels only after the disclosure opens', () => {
    expect(src).toContain('{toolsOpen && (')
    expect(at('{toolsOpen && (')).toBeLessThan(at('CourseOutlinePanel courseId'))
  })
})
