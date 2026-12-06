/**
 * The hands-free voice loop's callback names the translator it reads.
 *
 * `runVoiceReviewForCurrentCard` sets every line the loop says from `t` - reading, listening, no
 * answer, what was heard, the failure - and its dependency list was `[gradeMutation]`. The
 * translator was therefore captured from whichever render built the callback, so a person who
 * switched language mid-commute kept the old language until the callback happened to be rebuilt.
 *
 * Source contract, like review-bidi and review-voice-math: the page is a client component that
 * needs the app, a database and the browser's speech APIs to mount, so what can be stated exactly
 * is the dependency list in the source.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(join(__dirname, '../app/review/page.tsx'), 'utf8')

/** The dependency list that closes the hands-free review callback. */
function voiceLoopDeps(): string {
  const start = src.indexOf('const runVoiceReviewForCurrentCard = useCallback(')
  expect(start).toBeGreaterThan(-1)
  const end = src.indexOf('\n  )', start)
  expect(end).toBeGreaterThan(start)
  const block = src.slice(start, end)
  const open = block.lastIndexOf('[')
  return block.slice(open)
}

describe('the hands-free review loop and the translator', () => {
  it('lists the translator in the dependency list of the callback that reads it', () => {
    const deps = voiceLoopDeps()
    // The page reads its translator as `keys.t` now, so the object that has to be in the list is
    // `keys`: naming `t` alone would be satisfied by nothing the callback actually reads.
    expect(deps).toContain('keys')
    expect(deps).toMatch(/\[[^\]]*\bkeys\b[^\]]*\]/)
  })

  it('still reads every spoken line through the translator', () => {
    const start = src.indexOf('const runVoiceReviewForCurrentCard = useCallback(')
    const block = src.slice(start, src.indexOf('\n  )', start))
    expect(block).toContain("keys.t('l7.review.voice.reading')")
    expect(block).toContain("keys.t('l7.review.voice.error')")
  })
})
