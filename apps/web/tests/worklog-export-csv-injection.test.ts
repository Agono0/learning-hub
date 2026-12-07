/**
 * A task title that a spreadsheet would evaluate is exported as text, not as a formula.
 *
 * The worklog export writes one row per tracked session and the task title is the only
 * caller-supplied field in it. RFC 4180 quoting does not stop a spreadsheet from evaluating a cell
 * that starts with =, +, - or @, so the export prefixes those with an apostrophe.
 *
 * The rule is exported as `csvField` so it can be checked without a database. On main the first
 * four cases come back raw, which is the bug.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-worklog-csv-')), 'csv.db')

let csvField: typeof import('../src/server/handlers/tasks-worklog/export/route').csvField

beforeAll(async () => {
  csvField = (await import('../src/server/handlers/tasks-worklog/export/route')).csvField
})

describe('csvField', () => {
  it('keeps a formula-shaped title literal', () => {
    expect(csvField('=SUM(A1:A9)')).toBe("'=SUM(A1:A9)")
    expect(csvField('+1')).toBe("'+1")
    expect(csvField('-1')).toBe("'-1")
    expect(csvField('@cmd')).toBe("'@cmd")
  })

  it('quotes what RFC 4180 quotes, after the guard', () => {
    expect(csvField('Chapter 1, part 2')).toBe('"Chapter 1, part 2"')
    expect(csvField('say "hi"')).toBe('"say ""hi"""')
    expect(csvField('two\r\nlines')).toBe('"two\r\nlines"')
  })

  it('leaves an ordinary title alone', () => {
    expect(csvField('Read chapter 4')).toBe('Read chapter 4')
  })
})
