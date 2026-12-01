/** Submission caps, the late mark and the receipt (LMS-091, LMS-092). */
import { describe, expect, it } from 'vitest'
import {
  FILES_MAX,
  NOT_SUBMITTED,
  TEXT_MAX,
  TOTAL_BYTES_MAX,
  afterFailure,
  checkSubmission,
  isLate,
  isReference,
  remainingChars,
} from '../src/courses/submissions'
import {
  checksumShort,
  deletedReceipt,
  receiptLine,
  receiptReadableBy,
  receiptVisible,
  type Receipt,
} from '../src/courses/receipts'

const NOW = Date.UTC(2026, 11, 1, 9, 0)
const LATER = NOW + 3_600_000

const receipt = (over: Partial<Receipt> = {}): Receipt => ({
  reference: 'AB12-CD34',
  assignmentTitle: 'Essay',
  submittedAt: NOW,
  fileNames: ['essay.pdf'],
  checksum: 'abcdef1234567890',
  late: false,
  ...over,
})

describe('the caps', () => {
  it('refuses an empty draft and a text over the cap', () => {
    expect(checkSubmission({ kind: 'text', text: '   ' })).toEqual({ code: 'empty' })
    expect(checkSubmission({ kind: 'text', text: 'x'.repeat(TEXT_MAX + 1) })).toEqual({
      code: 'too_long',
      limit: TEXT_MAX,
    })
    expect(checkSubmission({ kind: 'text', text: 'fine' })).toBeNull()
    expect(remainingChars('abc')).toBe(TEXT_MAX - 3)
  })

  it('caps files at five and the total at 25 MB', () => {
    const file = { name: 'a.pdf', bytes: 10 }
    expect(checkSubmission({ kind: 'files', files: Array(FILES_MAX + 1).fill(file) })).toEqual({
      code: 'too_many_files',
      limit: FILES_MAX,
    })
    expect(
      checkSubmission({ kind: 'file', files: [{ name: 'big.zip', bytes: TOTAL_BYTES_MAX + 1 }] }),
    ).toEqual({ code: 'too_large', limit: TOTAL_BYTES_MAX })
  })
})

describe('arrival', () => {
  it('marks a late submission and keeps the work when an upload fails', () => {
    expect(isLate(NOW, NOW - 1)).toBe(true)
    expect(isLate(NOW, NOW + 1)).toBe(false)
    expect(isLate(NOW, null)).toBe(false)
    const kept = afterFailure({ kind: 'text', text: 'my work' }, 'offline')
    expect(kept.submitted).toBe(false)
    expect(kept.draft.text).toBe('my work')
    expect(NOT_SUBMITTED).toContain('not submitted')
  })
})

describe('the receipt', () => {
  it('shows the facts the learner saw, with a short checksum', () => {
    expect(checksumShort(receipt().checksum)).toBe('abcdef12')
    const line = receiptLine(receipt({ late: true }))
    expect(line).toContain('AB12-CD34')
    expect(line).toContain('essay.pdf')
    expect(line).toContain('checksum abcdef12')
    expect(line).toContain('late')
  })

  it('is readable by the learner and the teachers only', () => {
    expect(receiptReadableBy({ userId: 'u1', teacherUserIds: ['t1'] }, 'u1')).toBe(true)
    expect(receiptReadableBy({ userId: 't1', teacherUserIds: ['t1'] }, 'u1')).toBe(true)
    expect(receiptReadableBy({ userId: 'u2', teacherUserIds: ['t1'] }, 'u1')).toBe(false)
    expect(receiptVisible(receipt(), { userId: 'u1', teacherUserIds: [] }, 'u1')).toBe(true)
    expect(
      receiptVisible(receipt({ reference: 'nope' }), { userId: 'u1', teacherUserIds: [] }, 'u1'),
    ).toBe(false)
  })

  it('says deleted with the date instead of vanishing', () => {
    expect(deletedReceipt(receipt({ deletedAt: LATER }))).toContain('deleted')
    expect(isReference('AB12-CD34')).toBe(true)
    expect(isReference('ab12-cd34')).toBe(false)
  })
})
