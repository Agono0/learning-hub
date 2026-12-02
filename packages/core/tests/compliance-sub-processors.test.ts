import { describe, expect, it } from 'vitest'
import {
  SUB_PROCESSOR_NOTICE_DAYS,
  downloadSubProcessorList,
  listHistory,
  planChangeNotice,
  residencyConflicts,
  subProcessorPage,
  type ProcessorList,
  type SubProcessor,
} from '../src/compliance/sub-processors'

const mail: SubProcessor = {
  name: 'Postmark',
  purpose: 'sends workspace mail',
  dataCategories: ['email address', 'message content'],
  location: 'EU',
}

const analytics: SubProcessor = {
  name: 'Plausible',
  purpose: 'counts page visits without cookies',
  dataCategories: ['page path', 'country'],
  location: 'US',
}

const list: ProcessorList = { version: 4, updatedOn: '2026-06-01', entries: [mail, analytics] }

describe('the sub-processor list (SUB-001 to SUB-003)', () => {
  it('renders every entry with its four facts, dated and readable by any member', () => {
    const page = subProcessorPage(list)
    expect(page.entries).toHaveLength(2)
    expect(page.entries[0]).toEqual(mail)
    expect(page.updatedOn).toBe('2026-06-01')
    expect(page.readableBy).toBe('any member')
    expect(page.dpaLink).toContain('#sub-processors')
    expect(page.note).toContain('living appendix')
  })

  it('treats a location outside the committed regions as an incident', () => {
    const clean = residencyConflicts(list, ['EU', 'US'])
    expect(clean.conflicts).toEqual([])
    expect(clean.incidentClass).toBeNull()
    const conflict = residencyConflicts(list, ['EU'])
    expect(conflict.conflicts).toEqual([{ name: 'Plausible', location: 'US' }])
    expect(conflict.incidentClass).toBe('subprocessor.residency_conflict')
  })

  it('announces an addition ahead of time with the facts and the objection route', () => {
    expect(SUB_PROCESSOR_NOTICE_DAYS).toBe(30)
    const notice = planChangeNotice({
      change: 'added',
      entry: analytics,
      effectiveOn: '2026-08-01T00:00:00Z',
      todayIso: '2026-06-01T00:00:00Z',
      objectionRoute: 'privacy@example.com',
    })
    expect(notice.send).toBe(true)
    expect(notice.subject).toContain('2026-08-01')
    expect(notice.lines.join(' ')).toContain('Plausible')
    expect(notice.lines.join(' ')).toContain('Processing location: US')
    expect(notice.lines.join(' ')).toContain('privacy@example.com')
    expect(notice.sendAt).toBe('2026-06-01T00:00:00Z')
  })

  it('announces a removal after it takes effect', () => {
    const notice = planChangeNotice({
      change: 'removed',
      entry: mail,
      effectiveOn: '2026-06-01T00:00:00Z',
      todayIso: '2026-06-02T00:00:00Z',
      objectionRoute: 'privacy@example.com',
    })
    expect(notice.sendAt).toBe('2026-06-02T00:00:00Z')
    expect(notice.lines.join(' ')).toContain('stopped processing')
  })

  it('keeps the history newest first, each version dated with its summary', () => {
    const history = listHistory([
      { version: 3, updatedOn: '2026-03-01', entries: [mail], summary: 'added Postmark' },
      {
        version: 4,
        updatedOn: '2026-06-01',
        entries: [mail, analytics],
        summary: 'added Plausible',
      },
    ])
    expect(history.map((v) => v.version)).toEqual([4, 3])
    expect(history[0]?.summary).toBe('added Plausible')
  })

  it('downloads the same source as a document for the owner file', () => {
    const doc = downloadSubProcessorList(list)
    expect(doc.filename).toBe('sub-processors-v4-2026-06-01.txt')
    expect(doc.body).toContain('Postmark')
    expect(doc.body).toContain('version 4')
  })
})
