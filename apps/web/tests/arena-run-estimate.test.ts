import { describe, expect, it } from 'vitest'
import { runEstimateText } from '../src/components/arena/RunEstimateLine'
import { createAppTranslator } from '../src/lib/app-translator'

/** The English translator: the assertions below read the catalog's English text. */
const t = createAppTranslator('en', 'latn').t

describe('runEstimateText', () => {
  it('says typical pace with no history', () => {
    expect(runEstimateText(10, { sampleRuns: 0, medianMsPerCard: null }, t)).toContain(
      'typical pace',
    )
  })
  it('names the sample size when using the personal pace', () => {
    const line = runEstimateText(10, { sampleRuns: 7, medianMsPerCard: 6000 }, t)
    expect(line).toContain('your pace over 7 runs')
    expect(line).toContain('About 1 min')
  })
  it('mentions the boss at boss length only', () => {
    const none = { sampleRuns: 0, medianMsPerCard: null }
    expect(runEstimateText(20, none, t)).toContain('boss')
    expect(runEstimateText(5, none, t)).not.toContain('boss')
  })
})
