/**
 * The catalog row's title. It was `truncate` inside a 204px column, so every course name was
 * ellipsised at 390 - including short ones - while the card had vertical room to spare.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const source = readFileSync(join(__dirname, '../../app/courses/page.tsx'), 'utf8')

describe('the catalog card title', () => {
  it('wraps instead of truncating', () => {
    const at = source.indexOf('{course.title}')
    expect(at).toBeGreaterThan(-1)
    const block = source.slice(Math.max(0, at - 300), at)
    expect(block).not.toContain('truncate font-medium')
    expect(block).toContain('break-words')
  })
})
