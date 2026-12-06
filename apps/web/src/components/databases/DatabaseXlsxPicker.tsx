'use client'
import React, { useRef, useState } from 'react'
import { readXlsx, sheetToCsv, type XlsxWorkbook } from '@learning-hub/core/databases/import-xlsx'
import './databases-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

type T = (key: string, params?: Record<string, string | number>) => string

/** Literal keys so the catalog scan sees every one. */
const WARNING_KEYS: Record<string, string> = {
  error_cell: 'database.xlsx.warn.error_cell',
  merged: 'database.xlsx.warn.merged',
  fake_leap_day: 'database.xlsx.warn.fake_leap_day',
  truncated: 'database.xlsx.warn.truncated',
}

/**
 * DBS-309: pick an .xlsx file and, when it has several sheets, which sheet to
 * import. The sheet becomes CSV text and goes through the same mapping,
 * preview, duplicate, error report and Undo steps as a CSV file. The workbook
 * is read in the browser; nothing is uploaded until the reviewed import is
 * committed.
 */
export function DatabaseXlsxPicker({ t, chosen }: { t: T; chosen: (csv: string) => void }) {
  const [book, setBook] = useState<XlsxWorkbook | null>(null)
  const [sheet, setSheet] = useState(0)
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  async function pick(f: File | undefined) {
    if (!f) return
    setError('')
    setBook(null)
    try {
      const wb = readXlsx(new Uint8Array(await f.arrayBuffer()))
      setBook(wb)
      setSheet(0)
      chosen(sheetToCsv(wb.sheets[0]))
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    }
  }
  const current = book?.sheets[sheet]
  return (
    <div className="grid min-w-0 gap-2 text-sm">
      <label className="grid min-w-0 gap-2">
        {t('database.xlsx.file')}
        <input
          ref={file}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="min-h-11 w-full min-w-0 max-w-full text-sm file:me-2 file:min-h-11 file:max-w-40 file:rounded-lg file:border file:bg-transparent file:px-2"
          onChange={(e) => void pick(e.target.files?.[0])}
        />
      </label>
      {book && book.sheets.length > 1 && (
        <label className="grid gap-1">
          {t('database.xlsx.sheet')}
          <select
            className="min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600"
            aria-label={t('database.xlsx.sheet')}
            value={sheet}
            onChange={(e) => {
              const i = Number(e.target.value)
              setSheet(i)
              chosen(sheetToCsv(book.sheets[i]))
            }}
          >
            {book.sheets.map((s, i) => (
              <option key={s.name} value={i}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {current && current.warnings.length > 0 && (
        <ul className="list-disc ps-5 text-xs" data-testid="xlsx-warnings">
          {current.warnings.map((w) => (
            <li key={w.kind} className="break-words">
              {t(WARNING_KEYS[w.kind], { count: w.count })}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p dir="auto" role="alert" className="break-words text-rose-800 dark:text-rose-200">
          {error}
        </p>
      )}
    </div>
  )
}
