import { describe, expect, it } from 'vitest'
import {
  clampMax,
  cutLongSentence,
  extractHighlightCandidates,
  extractHighlightReport,
} from '../src/reading'

describe('highlight extractor observed behaviour (18.77 HLQ-001)', () => {
  it('cue_sentences_kept_plain_dropped', () => {
    const text =
      'Research shows that testing produces higher retention than passive review. It rained today and the streets were quiet.'
    expect(extractHighlightCandidates(text)).toHaveLength(1)
    expect(extractHighlightCandidates(text)[0]).toContain('Research shows')
  })

  it('cues_match_whole_words', () => {
    // "firstly" is not "first" and "Neverland" is not "never": both sentences
    // are ordinary prose and neither may become a highlight on a substring.
    const text =
      'Firstly we walked to the market and bought a loaf of bread. Neverland is a place in a story about children who fly.'
    expect(extractHighlightCandidates(text)).toEqual([])
  })

  it('a real cue word still counts', () => {
    const text =
      'We walked to the market because the bread there is baked every morning before dawn.'
    expect(extractHighlightCandidates(text)).toHaveLength(1)
  })

  it('lone_small_digit_not_a_cue', () => {
    const text = 'The room 12 on the second floor was quiet all afternoon and nobody used it.'
    expect(extractHighlightCandidates(text)).toEqual([])
    const withPercent =
      'About 40 percent of the students who tested themselves passed the exam on the first try.'
    expect(extractHighlightCandidates(withPercent)).toHaveLength(1)
  })

  it('abbreviation_not_split', () => {
    const text =
      'Dr. Smith found that sleep consolidates memory because the brain replays the day while you rest.'
    const candidates = extractHighlightCandidates(text)
    expect(candidates).toHaveLength(1)
    expect(candidates[0]).toMatch(/^Dr\. Smith/)
  })

  it('arabic_text_returns_candidates', () => {
    const text =
      'تُظهر الأبحاث أن الاختبار الذاتي يرفع الاستبقاء لأن الاستدعاء يعيد بناء المسارات العصبية في الدماغ.'
    const candidates = extractHighlightCandidates(text)
    expect(candidates).toHaveLength(1)
  })

  it('duplicates_removed', () => {
    const sentence =
      'Research shows that spaced practice beats massed practice for long term retention.'
    expect(extractHighlightCandidates(`${sentence} ${sentence}`)).toHaveLength(1)
  })

  it('max_clamped_1_to_50', () => {
    const sentence = (n: number) =>
      `Research shows finding ${n} and therefore it matters a great deal.`
    const text = Array.from({ length: 12 }, (_, i) => sentence(i + 1)).join(' ')
    expect(extractHighlightCandidates(text, -1)).toHaveLength(1)
    expect(extractHighlightCandidates(text, 0)).toHaveLength(1)
    expect(extractHighlightCandidates(text, Number.NaN)).toHaveLength(10)
    expect(extractHighlightCandidates(text, 999)).toHaveLength(12)
    expect(clampMax(Number.NaN)).toBe(10)
    expect(clampMax(999)).toBe(50)
  })

  it('over_400_cut_at_clause', () => {
    const clause = 'the principle holds because the evidence is consistent, '
    const long = `Research shows ${clause.repeat(12)}and it ends here.`
    expect(long.length).toBeGreaterThan(400)
    const cut = cutLongSentence(long)
    expect(cut.length).toBeLessThanOrEqual(400)
    // The cut lands on the clause break, so the fragment ends on a whole clause.
    expect(cut.endsWith('consistent')).toBe(true)
    expect(extractHighlightCandidates(long)).toHaveLength(1)
  })

  it('reports how many sentences were seen and how many scored', () => {
    const text =
      'Research shows that testing helps. It rained today and the streets were quiet. Because retrieval is effortful, it works.'
    const report = extractHighlightReport(text)
    expect(report.seen).toBe(3)
    expect(report.scored).toBe(2)
    expect(report.candidates).toHaveLength(2)
  })

  it('five_thousand_repeats_fast', () => {
    const sentence =
      'Research shows that spaced practice beats massed practice for long term retention. '
    const text = sentence.repeat(1000)
    const started = performance.now()
    extractHighlightCandidates(text)
    expect(performance.now() - started).toBeLessThan(500)
  })
})

describe('Arabic cues find ordinary textbook sentences (#5758)', () => {
  // The sentences #5758 reported: each one is an explanatory sentence of the kind a school text
  // writes, and each one scored nothing against the twelve phrases the list started with.
  it('a sentence that names a term and defines it is a candidate', () => {
    expect(
      extractHighlightCandidates(
        'التمثيل الضوئي هو عبارة عن عملية تحول ضوء الشمس إلى طاقة كيميائية داخل الورقة.',
      ),
    ).toHaveLength(1)
  })

  it('a sentence that reports a finding is a candidate', () => {
    expect(
      extractHighlightCandidates(
        'أظهرت الدراسات أن النوم العميق يثبت ما تعلمه الطالب في النهار.',
      ),
    ).toHaveLength(1)
  })

  it('a sentence that gives a consequence is a candidate', () => {
    expect(
      extractHighlightCandidates('نتيجة لذلك، يرتفع منسوب الماء في النهر خلال فصل الصيف.'),
    ).toHaveLength(1)
  })

  it('the cell sentence #5758 quoted now scores on its emphasis', () => {
    expect(
      extractHighlightCandidates('الخلية هي الوحدة الأساسية للحياة في جميع الكائنات الحية.'),
    ).toHaveLength(1)
  })

  it('a plain sentence with no cue is still not a candidate', () => {
    expect(
      extractHighlightCandidates('جلس الطالب في المقعد الأخير وانتظر بدء الحصة.'),
    ).toEqual([])
  })
})
