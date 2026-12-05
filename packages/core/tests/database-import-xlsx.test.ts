import { expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { excelSerialToIso, readXlsx, sheetToCsv } from '../src/databases/import-xlsx'

/** A small but real workbook layout: workbook, rels, shared strings, styles, sheets. */
function workbook(opts: { date1904?: boolean; sheet1?: string; extraSheets?: boolean } = {}) {
  const sheet1 =
    opts.sheet1 ??
    `<worksheet><sheetData>
<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row>
<row r="2"><c r="A2" t="s"><v>4</v></c><c r="B2" s="1"><v>45000</v></c><c r="C2" t="b"><v>1</v></c><c r="D2"><f>1+2</f><v>3.5</v></c></row>
<row r="3"><c r="A3" t="inlineStr"><is><t>a &amp; b</t></is></c><c r="B3" s="1"><v>45000.5</v></c><c r="C3" t="e"><v>#N/A</v></c></row>
</sheetData><mergeCells count="1"><mergeCell ref="A5:B5"/></mergeCells></worksheet>`
  const files: Record<string, Uint8Array> = {
    'xl/workbook.xml': strToU8(
      `<workbook xmlns:r="x"><workbookPr${opts.date1904 ? ' date1904="1"' : ''}/><sheets>
<sheet name="Books" sheetId="1" r:id="rId1"/>${opts.extraSheets ? '<sheet name="Hidden" sheetId="2" state="hidden" r:id="rId2"/><sheet name="Second" sheetId="3" r:id="rId3"/>' : ''}
</sheets></workbook>`,
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      `<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Target="/xl/worksheets/sheet3.xml"/></Relationships>`,
    ),
    'xl/sharedStrings.xml': strToU8(
      `<sst><si><t>Title</t></si><si><t>Due</t></si><si><t>Done</t></si><si><t>Score</t></si><si><r><t>عربي </t></r><r><t>ملف</t></r></si></sst>`,
    ),
    'xl/styles.xml': strToU8(
      `<styleSheet><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd hh:mm"/></numFmts><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>`,
    ),
    'xl/worksheets/sheet1.xml': strToU8(sheet1),
    'xl/worksheets/sheet2.xml': strToU8('<worksheet><sheetData/></worksheet>'),
    'xl/worksheets/sheet3.xml': strToU8(
      '<worksheet><sheetData><row r="1"><c r="A1" t="str"><v>x</v></c></row></sheetData></worksheet>',
    ),
  }
  return zipSync(files)
}

it('converts serials with the 1900 date system, including the fake leap day', () => {
  expect(excelSerialToIso(45000, 1900)).toBe('2023-03-15')
  expect(excelSerialToIso(61, 1900)).toBe('1900-03-01')
  expect(excelSerialToIso(59, 1900)).toBe('1900-02-28')
  expect(excelSerialToIso(60, 1900)).toBeNull()
  expect(excelSerialToIso(1, 1900)).toBe('1900-01-01')
  expect(excelSerialToIso(45000.5, 1900)).toBe('2023-03-15T12:00')
})

it('converts serials with the 1904 date system (same serial, four years and a day later)', () => {
  expect(excelSerialToIso(0, 1904)).toBe('1904-01-01')
  expect(excelSerialToIso(43538, 1904)).toBe('2023-03-15')
  // The same stored number means a different date in the two systems.
  expect(excelSerialToIso(45000, 1904)).not.toBe(excelSerialToIso(45000, 1900))
})

it('reads typed cells, shared and inline strings, Arabic text and formula results', () => {
  const wb = readXlsx(workbook())
  expect(wb.dateSystem).toBe(1900)
  const rows = wb.sheets[0].rows
  expect(rows[0]).toEqual(['Title', 'Due', 'Done', 'Score'])
  expect(rows[1]).toEqual(['عربي ملف', '2023-03-15', 'true', '3.5'])
  expect(rows[2]).toEqual(['a & b', '2023-03-15T12:00', '', ''])
  expect(wb.sheets[0].warnings.map((w) => w.kind).sort()).toEqual(['error_cell', 'merged'])
})

it('reads the 1904 flag from the workbook and applies it', () => {
  const wb = readXlsx(workbook({ date1904: true }))
  expect(wb.dateSystem).toBe(1904)
  expect(wb.sheets[0].rows[1][1]).toBe(excelSerialToIso(45000, 1904))
  expect(wb.sheets[0].rows[1][1]).not.toBe('2023-03-15')
})

it('lists visible sheets only, resolves absolute targets, and writes quoted CSV', () => {
  const wb = readXlsx(workbook({ extraSheets: true }))
  expect(wb.sheets.map((s) => s.name)).toEqual(['Books', 'Second'])
  expect(wb.sheets[1].rows).toEqual([['x']])
  expect(sheetToCsv({ name: 'n', rows: [['a,b', 'say "hi"', 'x']], warnings: [] })).toBe(
    '"a,b","say ""hi""",x',
  )
})

it('rejects a file that is not a workbook', () => {
  expect(() => readXlsx(strToU8('not a zip at all'))).toThrow(/valid \.xlsx/)
  expect(() => readXlsx(zipSync({ 'a.txt': strToU8('x') }))).toThrow(/valid \.xlsx/)
})

it('decodes every XML entity and numeric reference in cell text', () => {
  const sheet =
    '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>&lt;b&gt;bold&lt;/b&gt; &quot;q&quot; &apos;s&apos; &amp; &#65;&#x42;</t></is></c>' +
    '<c r="B1" t="inlineStr"><is><t>a&#0;b</t></is></c></row></sheetData></worksheet>'
  const wb = readXlsx(
    zipSync({
      'xl/workbook.xml': strToU8(
        '<workbook xmlns:r="x"><sheets><sheet name="S" sheetId="1" r:id="rId1"/></sheets></workbook>',
      ),
      'xl/_rels/workbook.xml.rels': strToU8(
        '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
      ),
      'xl/worksheets/sheet1.xml': strToU8(sheet),
    }),
  )
  expect(wb.sheets[0].rows[0][0]).toBe(`<b>bold</b> "q" 's' & AB`)
  expect(wb.sheets[0].rows[0][1]).toBe('ab')
})
