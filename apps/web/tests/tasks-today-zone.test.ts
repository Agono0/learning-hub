/**
 * The task surfaces read the reader's calendar day, not the UTC day (#3143), and the rollup decides
 * a completion's day by the same rule the handler does.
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
]

describe('the task surfaces', () => {
  for (const path of surfaces) {
    it(`${path} takes today from the calendar prefs zone`, () => {
      const src = read(path)
      expect(src).toContain('const { zone } = useCalendarPrefs()')
      expect(src).toContain('setToday(dayKeyInZone(new Date(), zone))')
      expect(src).not.toContain('new Date().toISOString().slice(0, 10)')
    })
  }
})

describe('the day a completion belongs to', () => {
  it('is decided by one rule in the rollup, not by the UTC prefix', () => {
    const rollup = read('../../../packages/db/src/repos/tasks-rollups.ts')
    expect(rollup).toContain('doneDayInZone(')
    expect(rollup).not.toContain('doneAt?.startsWith(day)')
    expect(rollup).toContain('zone?: string')
  })

  it('is the same rule the web helper reads', () => {
    expect(read('../src/lib/task-day.ts')).toContain('doneDayInZone(stamp, zone) === day')
  })
})

describe('the CLI finish-day', () => {
  it('closes the day in a zone, defaulting to the process zone', () => {
    const cli = read('../../../apps/cli/src/commands/tasks-reports.ts')
    expect(cli).toContain("flagValue(args, '--zone') ?? processZone()")
    expect(cli).toContain('finishDay(day, { zone })')
    expect(cli).toContain("usage: '[YYYY-MM-DD] [--zone ZONE]'")
  })
})
