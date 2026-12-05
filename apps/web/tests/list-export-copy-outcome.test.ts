/** The export panel reports the copy it made, not the copy it hoped for. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l6u-reading-lists'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l6u-reading-lists.ar'

const panel = readFileSync(
  join(__dirname, '../src/components/reading/lists/ListExportPanel.tsx'),
  'utf8',
)

describe('list export outcome line', () => {
  it('does not fire the clipboard write and forget it', () => {
    expect(panel).not.toMatch(/void navigator\.clipboard/)
    expect(panel).toContain('navigator.clipboard.writeText(preview.text).then(')
  })

  it('picks the line from the copy result', () => {
    expect(panel).toContain("const copied = await copy")
    expect(panel).toContain("t(copied ? 'l6u.export.done' : 'l6u.export.downloadedOnly')")
  })

  it('does not release the blob URL on the line after the click', () => {
    expect(panel).not.toMatch(/anchor\.click\(\)\s*\n\s*URL\.revokeObjectURL/)
  })

  it('has the download-only line in English and Arabic', () => {
    expect(en['l6u.export.downloadedOnly']).toBeTruthy()
    expect(ar['l6u.export.downloadedOnly']).toMatch(/[\u0600-\u06FF]/)
    expect(en['l6u.export.downloadedOnly']).not.toBe(en['l6u.export.done'])
  })
})
