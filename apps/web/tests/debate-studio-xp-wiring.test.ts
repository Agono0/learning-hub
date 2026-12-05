/**
 * The XP pill on /debate's studio: the balance comes from the app's own record (GET /api/dashboard's
 * xpTotal) and the studio keeps no counter of its own. Before this, the pill started at 120 for
 * every learner and added deltas nothing awarded, so the number on screen and the number in the
 * record were unrelated.
 *
 * Read from the two source files, so reverting either side fails here.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const page = readFileSync(join(__dirname, '../app/debate/page.tsx'), 'utf8')
const studio = readFileSync(join(__dirname, '../src/components/SocraticDialecticStudio.tsx'), 'utf8')

describe('/debate studio XP pill', () => {
  it('reads the balance from the dashboard record', () => {
    expect(page).toContain('xpBalance={xp.data?.xpTotal ?? null}')
    expect(page).toContain("queryFn: () => apiGet<{ xpTotal: number }>('/api/dashboard')")
  })

  it('keeps no counter of its own in the studio', () => {
    expect(studio).toContain('xpBalance')
    expect(studio).toContain('<span>{xpBalance} XP</span>')
    expect(studio).not.toContain('useState(120)')
    expect(studio).not.toContain('setUserXp')
  })
})
