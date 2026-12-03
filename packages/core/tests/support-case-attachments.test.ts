import { describe, expect, it } from 'vitest'
import {
  CASE_ATTACHMENT_RETENTION_DAYS,
  caseAttachment,
  retention,
  sessionLines,
} from '../src/support/case-attachments'

describe('ENC-465 logs and a support session', () => {
  it('rules 1 and 2: support reads the file the person sent, with no remote path', () => {
    const attachment = caseAttachment()
    expect(attachment.remoteReadPathExists).toBe(false)
    expect(attachment.readFromTheCaseFile).toBe(true)
    expect(attachment.lineCountShownToThePerson).toBe(true)
  })

  it('rule 7: no excerpt is stored beside the file', () => {
    expect(caseAttachment().excerptStoredSeparately).toBe(false)
  })

  it('rule 3: the case keeps the file for ninety days and says so', () => {
    expect(CASE_ATTACHMENT_RETENTION_DAYS).toBe(90)
    const fresh = retention({ daysSinceUpload: 89, personAskedToDelete: false })
    expect(fresh.kept).toBe(true)
    expect(fresh.deleted).toBe(false)
    expect(fresh.caseSaysHowLong).toBe(true)
    const expired = retention({ daysSinceUpload: 90, personAskedToDelete: false })
    expect(expired.deleted).toBe(true)
    expect(expired.deletionRecorded).toBe(true)
  })

  it('rule 4: a person can ask for earlier deletion and the deletion is recorded', () => {
    const asked = retention({ daysSinceUpload: 3, personAskedToDelete: true })
    expect(asked.kept).toBe(false)
    expect(asked.deleted).toBe(true)
    expect(asked.deletionRecorded).toBe(true)
  })

  it('rule 6: a session writes a start and an end line and no per-action line', () => {
    const lines = sessionLines()
    expect(lines.lines).toEqual(['support.session.start', 'support.session.end'])
    expect(lines.perActionLines).toBe(0)
    expect(lines.changesTheLogContents).toBe(false)
  })
})
