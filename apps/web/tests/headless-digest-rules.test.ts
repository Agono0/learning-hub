/**
 * The weekly digest job uses core's digest rules, and keeps no second copy of them.
 *
 * `apps/server/src/digest.ts` runs as a one-shot process: importing it opens a database and starts
 * the job, so the tie has to be read off the source rather than by loading the module. What is
 * checked is the thing that actually drifts: the window, the summary's shape, the push wording and
 * the log lines live in `@learning-hub/core/platform-server/digest`, and none of them is written out
 * a second time here.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = readFileSync(new URL('../../../apps/server/src/digest.ts', import.meta.url), 'utf8')

describe('the weekly digest job (PLAT-1772)', () => {
  it('takes the window, the summary, the push body and the log lines from core', () => {
    expect(source).toContain("from '@learning-hub/core/platform-server/digest'")
    // Call sites, not just imported names: an unused import would satisfy a name check while the
    // job went back to its own copy.
    for (const call of [
      'digestWindow(now)',
      'buildDigestSummary(now, week)',
      'digestPushBody(week)',
      'digestPushLogLine(result.sent)',
      'digestNoticeLines(plan)',
      'planDigest({',
    ]) {
      expect(source, `${call} is where the job uses the rule`).toContain(call)
    }
  })

  it('does not write the rules out again', () => {
    // Each of these is a value core owns. Finding one here means a second copy came back.
    expect(source).not.toContain('7 * 24 * 60 * 60 * 1000')
    expect(source).not.toContain('focus minutes this week')
    expect(source).not.toContain('Open Weekly Review')
    expect(source).not.toContain('no LEARNING_HUB_WEBHOOKS targets configured')
    expect(source).not.toContain("kind: 'weekly-digest'")
    expect(source).not.toContain('push sent to')
    // The notice lines come from core's rule, so the job never prints a line of its own invention -
    // the one that said "nothing sent" on a run that then pushed.
    expect(source).not.toContain('NO_TARGETS_LINE')
  })
})
