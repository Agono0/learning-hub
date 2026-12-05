/**
 * The retention planner reports a failed run once, through the shared write-failure notice.
 *
 * Its mutation already calls reportWriteFailure in onError, and the page also rendered
 * `run.error.message` in a danger callout, so the failure appeared twice and the second time as
 * the transport's text.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const FILE = 'src/components/retention-planner/RetentionPlannerStudio.tsx'

describe('RetentionPlannerStudio', () => {
  it('never renders the failed run message', () => {
    const src = readFileSync(resolve(__dirname, '../..', FILE), 'utf8')
    const offenders = src.split('\n').filter((line) => /\brun\.error\.message\b/.test(line))
    expect(offenders).toEqual([])
  })

  it('still reports the failure through reportWriteFailure', () => {
    const src = readFileSync(resolve(__dirname, '../..', FILE), 'utf8')
    expect(src).toContain('reportWriteFailure')
  })
})
