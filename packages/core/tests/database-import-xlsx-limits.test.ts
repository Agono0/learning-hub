import { expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { excelSerialToIso, readXlsx } from '../src/databases/import-xlsx'

function book(files: Record<string, string>) {
  return zipSync(
    Object.fromEntries(Object.entries(files).map(([name, xml]) => [name, strToU8(xml)])),
  )
}

const WORKBOOK =
  '<workbook xmlns:r="x"><sheets><sheet name="Books" sheetId="1" r:id="rId1"/></sheets></workbook>'
const RELS =
  '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>'

function withSheet(sheet1: string) {
  return book({
    'xl/workbook.xml': WORKBOOK,
    'xl/_rels/workbook.xml.rels': RELS,
    'xl/worksheets/sheet1.xml': sheet1,
  })
}

it('bounds the serial range and rounds the time of day without rolling the day', () => {
  expect(excelSerialToIso(2_958_465, 1900)).not.toBeNull()
  expect(excelSerialToIso(2_958_466, 1900)).toBeNull()
  expect(excelSerialToIso(-1, 1900)).toBeNull()
  expect(excelSerialToIso(Number.NaN, 1900)).toBeNull()
  expect(excelSerialToIso(Number.POSITIVE_INFINITY, 1900)).toBeNull()
  expect(excelSerialToIso(45_000.9999999, 1900)).toBe('2023-03-16')
  expect(excelSerialToIso(45_000.999, 1900)).toBe('2023-03-15T23:59')
})

it('counts truncated rows and columns instead of growing the grid', () => {
  const rows = readXlsx(
    withSheet(
      '<worksheet><sheetData><row r="1"><c r="A1" t="str"><v>kept</v></c></row>' +
        '<row r="50001"><c r="A50001" t="str"><v>dropped</v></c></row></sheetData></worksheet>',
    ),
  )
  expect(rows.sheets[0].rows).toEqual([['kept']])
  expect(rows.sheets[0].warnings).toEqual([{ sheet: 'Books', kind: 'truncated', count: 1 }])

  const cols = readXlsx(
    withSheet(
      '<worksheet><sheetData><row r="1"><c r="A1" t="str"><v>kept</v></c>' +
        '<c r="GS1" t="str"><v>dropped</v></c></row></sheetData></worksheet>',
    ),
  )
  expect(cols.sheets[0].rows).toEqual([['kept']])
  expect(cols.sheets[0].warnings).toEqual([{ sheet: 'Books', kind: 'truncated', count: 1 }])
})

it('refuses a workbook with no visible sheets and a zip with no workbook part', () => {
  expect(() =>
    readXlsx(
      book({
        'xl/workbook.xml':
          '<workbook xmlns:r="x"><sheets><sheet name="Hidden" sheetId="1" state="hidden" r:id="rId1"/></sheets></workbook>',
        'xl/_rels/workbook.xml.rels': RELS,
        'xl/worksheets/sheet1.xml': '<worksheet><sheetData/></worksheet>',
      }),
    ),
  ).toThrow('no visible sheets')

  expect(() => readXlsx(book({ 'xl/styles.xml': '<styleSheet/>' }))).toThrow(
    'not a valid .xlsx file',
  )
})
