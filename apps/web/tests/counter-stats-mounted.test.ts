/**
 * The habits page mounts the counter stats panel (S3-31, matrix row `simple-counter`).
 *
 * The panel was written for this page and never mounted: the page mounted `SimpleCounters`, which
 * carries the write (tap, undo, archive, create, delete). So the mount is the panel's own job — the
 * streak and the 14-day sparkline for each live counter — placed under the cards, with the tap left
 * to them. These are source assertions because the section reads on the client: there is no data to
 * render here, and the panel's own rendering is covered in task-counter-stats.test.ts.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { copy } from './support/copy'

const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string): string => readFileSync(join(WEB, rel), 'utf8')

describe('the counter stats section on the habits page', () => {
  it('is mounted under the counters, with the page day key', () => {
    const page = read('app/habits/page.tsx')
    expect(page).toContain("from '@/components/tasks/CounterStatsSection'")
    expect(page).toContain('<SimpleCounters today={today} />')
    expect(page).toContain('<CounterStatsSection today={today} />')
    // The day key the streaks use comes from the device, after mount, not from the server render.
    expect(page).toContain('setToday(dayKey(new Date(), new Date().getTimezoneOffset()))')
  })

  it('renders the panel with a catalog heading and no second tap button', () => {
    const section = read('src/components/tasks/CounterStatsSection.tsx')
    expect(section).toContain('<CounterStatsPanel')
    expect(section).toContain('showTap={false}')
    expect(section).toContain("t('counter.stats.title')")
    // The heading is a key, and the key has to exist for the surface to paint words.
    expect(() => copy('counter.stats.title')).not.toThrow()
  })

  it('reads the counters through the routes the cards write, on the shared cache prefix', () => {
    const section = read('src/components/tasks/CounterStatsSection.tsx')
    expect(section).toContain("'/api/tasks-counters?all=1'")
    expect(section).toContain('`/api/tasks-counters/${c.id}`')
    expect(section).toContain("['tasks-counters', 'stats', today]")
  })
})
