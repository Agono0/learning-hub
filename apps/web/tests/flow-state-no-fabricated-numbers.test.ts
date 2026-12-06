/**
 * #2258: the Flow readiness card printed numbers nobody measured.
 *
 * `FlowStatePanel` defaulted `accuracy` to 0.85 and `elapsedMinutes` to 0, queried the endpoint
 * with them, and posted `averageLatencyMs: 2500` and `cardsAnswered: minutes * 2` as if they were
 * telemetry. `/focus` passed no props, so every figure on the card was invented.
 *
 * The card is off the page until something real can feed it: a real accuracy source and the
 * timer's own elapsed minutes. The component is kept rather than deleted, and nothing mounts it.
 * This test keeps it unmounted in the meantime.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')
const read = (rel: string) => readFileSync(join(WEB, rel), 'utf8')
const PANEL = 'src/components/FlowStatePanel.tsx'

describe('#2258 no flow-readiness card prints unmeasured numbers', () => {
  it('no page mounts the panel', () => {
    for (const rel of ['app/focus/page.tsx', 'src/components/focus/FocusLifecycle.tsx']) {
      expect(read(rel)).not.toContain('FlowStatePanel')
    }
  })

  it('the panel is kept on disk, unmounted, for whoever wires a real source into it', () => {
    expect(existsSync(join(WEB, PANEL))).toBe(true)
    expect(read(PANEL)).toContain('export function FlowStatePanel')
  })

  it('the invented latency and card counts are not written into the focus page or lifecycle', () => {
    for (const rel of ['app/focus/page.tsx', 'src/components/focus/FocusLifecycle.tsx']) {
      const src = read(rel)
      expect(src).not.toContain('averageLatencyMs: 2500')
      expect(src).not.toContain('accuracy = 0.85')
    }
  })
})
