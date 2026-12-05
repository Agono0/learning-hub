/**
 * The task surfaces read the reader's calendar day, not the UTC day (#3143).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')

const surfaces = [
  '../app/tasks/page.tsx',
  '../app/tasks/projects/page.tsx',
  '../app/tasks/projects/detail/page.tsx',
  '../app/tasks/tags/page.tsx',
  '../app/tasks/tags/detail/page.tsx',
  '../app/tasks/finish-day/page.tsx',
]

describe('the task surfaces', () => {
  for (const path of surfaces) {
    it(`${path} takes today from the reader zone`, () => {
      const src = read(path)
      expect(src).toContain('setToday(readerToday())')
      expect(src).not.toContain('new Date().toISOString().slice(0, 10)')
    })
  }

  it('finish-day tells the handler which zone its day is in', () => {
    expect(read('../app/tasks/finish-day/page.tsx')).toContain('zone: readerZone()')
  })

  it('the handler and the rollup decide a completion day the same way', () => {
    const handler = read('../src/server/handlers/tasks-finish-day/route.ts')
    const rollup = readFileSync(
      new URL('../../../packages/db/src/repos/tasks-rollups.ts', import.meta.url),
      'utf8',
    )
    for (const src of [handler, rollup]) {
      expect(src).toContain('doneDayInZone(')
      expect(src).not.toContain('doneAt?.startsWith(day)')
    }
    expect(handler).toContain('isValidZone(body.zone)')
  })
})
