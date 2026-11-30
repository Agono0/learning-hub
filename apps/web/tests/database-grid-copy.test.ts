import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * DBS-330 wiring: the table puts cells on the clipboard as TSV, and leaves the
 * browser alone when the user is selecting text inside an editor.
 */

const here = dirname(fileURLToPath(import.meta.url))
const table = readFileSync(
  join(resolve(here, '..'), 'src/components/databases/DatabaseTable.tsx'),
  'utf8',
)

describe('database grid copy', () => {
  it('serializes through the core helper', () => {
    expect(table).toContain('gridCopyTsv')
    expect(table).toContain("e.clipboardData.setData('text/plain', text)")
    expect(table).toContain('e.preventDefault()')
  })

  it('copies selected rows with their header, else the focused cell', () => {
    expect(table).toContain('if (selected.length)')
    expect(table).toContain('header: true')
    expect(table).toContain("target.closest<HTMLElement>('[data-cell]')")
  })

  it('does not take over a text selection inside an editor', () => {
    expect(table).toContain(
      "target.closest<HTMLInputElement | HTMLTextAreaElement>('input, textarea')",
    )
    expect(table).toContain('editor.selectionStart !== editor.selectionEnd')
  })

  it('listens on the table viewport', () => {
    expect(table).toContain('onCopy={onCopy}')
  })
})
