/**
 * #2258, #5083: the flow readiness card and its endpoint must not print or send numbers nobody
 * measured.
 *
 * 7848cb30b took the card off /focus because its only caller passed no props, so it printed a
 * default accuracy of 85 percent and one flow minute with nothing measured, and POSTed a fixed
 * latency with a card count derived from the minutes slider. The card is back on the page now, with
 * the timer's own minutes, one line saying the values come from the sliders, and no invented fields.
 * Both handlers stopped building telemetry the caller did not send, and the GET refuses a request
 * that does not state an accuracy instead of defaulting one.
 *
 * Source-driven, not a render: the numbers that must not exist are written into these sources.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')
const read = (rel: string) => readFileSync(join(WEB, rel), 'utf8')
const PANEL = 'src/components/FlowStatePanel.tsx'
const readLane = (name: string) =>
  readFileSync(
    join(WEB, '..', '..', 'packages', 'core', 'src', 'i18n', 'catalogs', 'lanes', `${name}.ts`),
    'utf8',
  )

describe('#5083 the flow card and its endpoints use only what was stated', () => {
  it('the focus page mounts the card with the timer minutes', () => {
    const page = read('app/focus/page.tsx')
    expect(page).toContain("import { FlowStatePanel } from '@/components/FlowStatePanel'")
    expect(page).toContain('<FlowStatePanel elapsedMinutes={')
  })

  it('the card sends no latency and no card count, says the values are hand set, and hides the ratio when latency is unknown', () => {
    const src = read(PANEL)
    expect(src).not.toContain('averageLatencyMs')
    expect(src).not.toContain('cardsAnswered')
    expect(src).toContain('latencyKnown')
    // #5812 moved every sentence into the `foc-flow-readiness` lane, so the line that says the
    // numbers are hand set is now a key. Both halves stay asserted: the card paints that key, and
    // the English value still says the values were not measured.
    expect(src).toContain("t.t('flow.handSet')")
    expect(readLane('foc-flow-readiness')).toContain('not on measured review data')
  })

  it('neither handler builds telemetry the caller did not send', () => {
    const web = read('src/server/handlers/cognitive/flow-state/route.ts')
    const server = readFileSync(join(WEB, '..', 'server', 'src', 'routes', 'cognitive.ts'), 'utf8')
    for (const src of [web, server]) {
      expect(src).not.toContain('averageLatencyMs: 2500')
      expect(src).not.toContain('cardsAnswered: Math.round(elapsedMinutes * 2)')
      expect(src).not.toContain('.max(1).default(0.85)')
    }
  })
})
