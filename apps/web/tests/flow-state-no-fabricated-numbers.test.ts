/**
 * #2258: the Flow readiness card printed numbers nobody measured.
 *
 * `FlowStatePanel` defaulted `accuracy` to 0.85 and `elapsedMinutes` to 0, queried the endpoint
 * with them, and posted `averageLatencyMs: 2500` and `cardsAnswered: minutes * 2` as if they were
 * telemetry. `/focus` passed no props, so every figure on the card was invented.
 *
 * The card is gone until something real can feed it: a real accuracy source and the timer's own
 * elapsed minutes. This test keeps it from coming back with invented defaults in the meantime.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')
const read = (rel: string) => readFileSync(join(WEB, rel), 'utf8')

describe('#2258 no flow-readiness card prints unmeasured numbers', () => {
  it('the fabricated panel is gone and no page mounts it', () => {
    expect(existsSync(join(WEB, 'src/components/FlowStatePanel.tsx'))).toBe(false)
    for (const rel of ['app/focus/page.tsx', 'src/components/focus/FocusLifecycle.tsx']) {
      expect(read(rel)).not.toContain('FlowStatePanel')
    }
  })

  it('no page calls the flow-state endpoint, so the card cannot come back unmeasured', () => {
    for (const rel of ['app/focus/page.tsx', 'src/components/focus/FocusLifecycle.tsx']) {
      expect(read(rel)).not.toContain('cognitive/flow-state')
    }
  })

  it('the invented latency and card counts are not written anywhere in the app', () => {
    for (const rel of ['app/focus/page.tsx', 'src/components/focus/FocusLifecycle.tsx']) {
      const src = read(rel)
      expect(src).not.toContain('averageLatencyMs: 2500')
      expect(src).not.toContain('accuracy = 0.85')
    }
  })
})
