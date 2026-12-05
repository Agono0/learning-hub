import { expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { excelSerialToIso, readXlsx } from '../src/databases/import-xlsx'

function book(files: Record<string, string>) {
  return zipSync(Object.fromEntries(Object.entries(files).map(([n, x]) => [n, strToU8(x)])))
}

const PARTS = {
  'xl/workbook.xml':
    '<workbook xmlns:r="x"><sheets><sheet name="S" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':
    '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
  'xl/worksheets/sheet1.xml':
    '<worksheet><sheetData><row r="1"><c r="A1" s="1"><v>45000</v></c></row></sheetData></worksheet>',
}

it('treats a style index as a date only when a styles part says so', () => {
  const withStyles = readXlsx(
    book({
      ...PARTS,
      'xl/styles.xml':
        '<styleSheet><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>',
    }),
  )
  expect(withStyles.sheets[0].rows[0][0]).toBe('2023-03-15')

  const withoutStyles = readXlsx(book(PARTS))
  expect(withoutStyles.sheets[0].rows[0][0]).toBe('45000')
})

it('reads a custom date format as a date and a non-date format as a number', () => {
  const wb = readXlsx(
    book({
      ...PARTS,
      'xl/styles.xml':
        '<styleSheet><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>' +
        '<cellXfs count="3"><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="9"/></cellXfs></styleSheet>',
      'xl/worksheets/sheet1.xml':
        '<worksheet><sheetData><row r="1"><c r="A1" s="1"><v>45000</v></c><c r="B1" s="2"><v>0.5</v></c></row></sheetData></worksheet>',
    }),
  )
  expect(wb.sheets[0].rows[0][0]).toBe('2023-03-15')
  expect(wb.sheets[0].rows[0][1]).toBe('0.5')
})

it('rolls a time of day into the next day only at 1440 minutes', () => {
  // 45000 is 2023-03-15. A fraction of a day rounds to the nearest minute.
  expect(excelSerialToIso(45000 + 1439 / 1440, 1900)).toBe('2023-03-15T23:59')
  expect(excelSerialToIso(45000 + 1439.4 / 1440, 1900)).toBe('2023-03-15T23:59')
  expect(excelSerialToIso(45000 + 1439.6 / 1440, 1900)).toBe('2023-03-16')
  expect(excelSerialToIso(45000 + 1, 1900)).toBe('2023-03-16')
})
