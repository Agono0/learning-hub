/**
 * Starter-library rows: the text block carried `flex-1` (a zero basis) inside a wrapping row, so
 * at 390 it was squeezed to ~150px and the name broke over three lines.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const source = readFileSync(join(__dirname, '../../app/courses/page.tsx'), 'utf8')

describe('the starter library row', () => {
  it('gives the text block a basis the row can wrap on', () => {
    expect(source).toContain('flex-[1_1_12rem]')
    const at = source.indexOf('flex-[1_1_12rem]')
    expect(source.slice(at - 120, at)).not.toContain('flex min-w-0 flex-1 items-start')
  })
})
