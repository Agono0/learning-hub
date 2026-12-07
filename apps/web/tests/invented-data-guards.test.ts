/**
 * Two surfaces that showed data nobody produced: a calibration card that drew its curve from six
 * sample judgments, and an ingest form that opened holding a lecture the reader never pasted.
 *
 * Both are source-driven, not renders: the defect is a default value in the source, and the guard
 * that matters is that the default stays gone.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')
const read = (rel: string) => readFileSync(join(WEB, rel), 'utf8')

describe('no surface shows data nobody produced', () => {
  it('the calibration card carries no sample judgments', () => {
    const card = read('src/ui/MetacognitiveCalibrationCard.tsx')
    expect(card).not.toContain('SAMPLE_BENCHMARKS')
    expect(card).toContain('initialJudgments = []')
  })

  it('the review page plots the reader’s own trials, and shows no card without any', () => {
    const page = read('app/review/page.tsx')
    expect(page).toContain('/api/cognitive/metacognition')
    expect(page).toContain('sampleSize > 0')
    expect(page).toContain('initialJudgments={calibration.data.trials}')
  })

  it('the ingest form opens empty and stays empty when the medium changes', () => {
    const studio = read('src/components/UniversalIngestStudio.tsx')
    expect(studio).toContain("const [title, setTitle] = useState('')")
    expect(studio).toContain("const [rawText, setRawText] = useState('')")
    // The sample is reachable, but only through the button that says so.
    expect(studio).toContain('onClick={loadSample}')
    const handleMediaChange = studio.slice(studio.indexOf('const handleMediaChange'))
    expect(handleMediaChange.slice(0, 400)).not.toContain('SAMPLE_DATA')
  })
})
