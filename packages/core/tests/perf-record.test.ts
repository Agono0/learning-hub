/**
 * The release record (spec 16.40, SPD-008 rules 1 to 6). A record is the artefact that stops "we did not
 * measure it" from turning into "it was fine": every row either carries a number with a device and a
 * method, or it says not measured, and the summary says which of the two the file is made of.
 */
import { describe, expect, it } from 'vitest'
import { renderRecord, emptyRecord, type RecordEntry } from '../src/perf/record'

const measured = (kb: number) => ({
  path: '/review',
  initialJsKb: kb,
  measuredAt: '2026-12-03T09:00:00.000Z',
  device: 'Chrome 141, production build',
  method: 'npm run perf:record -- --measurements docs/perf/2026-12-03.measurements.json',
})

const input = (entries: RecordEntry[]) => ({
  release: '2026-12-03',
  generatedAt: '2026-12-03T12:00:00.000Z',
  entries,
})

describe('renderRecord', () => {
  it('says plainly when nothing in the record is measured', () => {
    const markdown = renderRecord(input([{ path: '/review', measurement: null }]))
    expect(markdown).toMatch(/\*\*Nothing in this record is measured\.\*\*/)
    expect(markdown).toContain('not measured')
  })

  it('prints the budget beside a measured row, so a failure is visible without the table', () => {
    const markdown = renderRecord(input([{ path: '/review', measurement: measured(120) }]))
    expect(markdown).toContain('120 KB')
    expect(markdown).toContain('250 KB')
    expect(markdown).toMatch(/\| under \|/)
    expect(markdown).toMatch(/1 of 1 rows are measured/)
  })

  it('lists an over-budget row at the top and marks it in the table', () => {
    const markdown = renderRecord(input([{ path: '/review', measurement: measured(400) }]))
    const overSection = markdown.indexOf('## Over budget')
    const rowsSection = markdown.indexOf('## Rows')
    expect(overSection).toBeGreaterThan(-1)
    expect(overSection).toBeLessThan(rowsSection)
    expect(markdown).toContain('**over**')
    expect(markdown).toMatch(/150 KB over/)
  })

  it('rejects a number with no device or no method, rather than printing it', () => {
    expect(() =>
      renderRecord(input([{ path: '/review', measurement: { ...measured(120), device: '  ' } }])),
    ).toThrow(/no device or no method/)
    expect(() =>
      renderRecord(input([{ path: '/review', measurement: { ...measured(120), method: '' } }])),
    ).toThrow(/no device or no method/)
  })

  it('classifies a route with the budget table when the row does not name a surface', () => {
    const markdown = renderRecord(input([{ path: '/review', measurement: measured(120) }]))
    expect(markdown).toContain('| `/review` | study |')
  })

  it('names the devices the numbers came from', () => {
    const markdown = renderRecord(
      input([
        { path: '/review', measurement: measured(120) },
        {
          path: '/reading',
          measurement: {
            ...measured(90),
            path: '/reading',
            device: 'Firefox 133, production build, mid-range Android',
          },
        },
      ]),
    )
    expect(markdown).toContain('Chrome 141, production build')
    expect(markdown).toContain('Firefox 133, production build, mid-range Android')
  })
})

describe('emptyRecord', () => {
  it('writes one not-measured row per route, which is the honest starting state', () => {
    const markdown = emptyRecord('2026-12-03', '2026-12-03T12:00:00.000Z', ['/review', '/reading'])
    expect(markdown.match(/not measured/g)?.length).toBeGreaterThanOrEqual(2)
    expect(markdown).toMatch(/no build measurement yet/)
    expect(markdown).toMatch(/No method to record: nothing was measured\./)
  })
})
