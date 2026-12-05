import { expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { readXlsx } from '../src/databases/import-xlsx'

function book(files: Record<string, string | Uint8Array>) {
  return zipSync(
    Object.fromEntries(
      Object.entries(files).map(([n, x]) => [n, typeof x === 'string' ? strToU8(x) : x]),
    ),
  )
}

const RELS =
  '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>'

it('flags the 1900 fake leap day instead of inventing a date for it', () => {
  const wb = readXlsx(
    book({
      'xl/workbook.xml': strToU8(
        '<workbook xmlns:r="x"><sheets><sheet name="S" sheetId="1" r:id="rId1"/></sheets></workbook>',
      ),
      'xl/_rels/workbook.xml.rels': strToU8(RELS),
      'xl/styles.xml': strToU8(
        '<styleSheet><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>',
      ),
      'xl/worksheets/sheet1.xml': strToU8(
        '<worksheet><sheetData><row r="1"><c r="A1" s="1"><v>60</v></c><c r="B1" s="1"><v>61</v></c></row></sheetData></worksheet>',
      ),
    }),
  )
  const rows = wb.sheets[0].rows
  expect(rows[0][1]).toBe('1900-03-01')
  expect(rows[0][0]).toBe('60')
  expect(wb.sheets[0].warnings).toEqual([{ sheet: 'S', kind: 'fake_leap_day', count: 1 }])
})

it('skips empty cells and a sheet part that is missing from the archive', () => {
  const wb = readXlsx(
    book({
      'xl/workbook.xml': strToU8(
        '<workbook xmlns:r="x"><sheets><sheet name="Present" sheetId="1" r:id="rId1"/><sheet name="Gone" sheetId="2" r:id="rId2"/></sheets></workbook>',
      ),
      'xl/_rels/workbook.xml.rels': strToU8(RELS),
      'xl/worksheets/sheet1.xml': strToU8(
        '<worksheet><sheetData><row r="1"><c r="A1" t="str"><v>kept</v></c><c r="B1" t="str"><v></v></c><c r="C1" t="b"><v>2</v></c></row></sheetData></worksheet>',
      ),
    }),
  )
  expect(wb.sheets.map((s) => s.name)).toEqual(['Present'])
  expect(wb.sheets[0].rows).toEqual([['kept']])
})
