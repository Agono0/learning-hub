import { describe, it, expect } from 'vitest'
import {
  nextFragment,
  resurfaceHighlights,
  triageUpdate,
  resurfaceSeen,
  extractHighlightCandidates,
  splitSentencesForHighlights,
  snoozeUntil,
  sourceToClozePrompt,
  type HighlightRow,
  type ReadingSource,
} from '../src/reading'

describe('Reading Pipeline Domain Logic', () => {
  describe('nextFragment (SuperMemo incremental reading chunker)', () => {
    it('returns an empty done fragment when source content has no words', () => {
      const source: ReadingSource = { content: '   ' }
      const frag = nextFragment(source)
      expect(frag.done).toBe(true)
      expect(frag.words).toBe(0)
      expect(frag.position).toBe(100)
    })

    it('extracts wordsPerDay starting at position 0 and advances nextPosition', () => {
      const words = Array.from({ length: 1000 }, (_, i) => `word${i}`)
      const source: ReadingSource = { content: words.join(' '), position: 0 }
      const frag = nextFragment(source, 200)

      expect(frag.fromWord).toBe(0)
      expect(frag.toWord).toBe(200)
      expect(frag.words).toBe(200)
      expect(frag.position).toBe(0)
      expect(frag.nextPosition).toBe(20) // 200 / 1000 = 20%
      expect(frag.done).toBe(false)
    })

    it('flags done=true when reading reaches or exceeds document length', () => {
      const source: ReadingSource = { content: 'one two three four five', position: 60 }
      const frag = nextFragment(source, 10)
      expect(frag.done).toBe(true)
      expect(frag.nextPosition).toBe(100)
    })
  })

  describe('resurfaceHighlights (Readwise-style decay and triage queue)', () => {
    const today = new Date('2026-11-09T12:00:00Z')

    it('excludes discarded highlights (triaged === 2)', () => {
      const highlights: HighlightRow[] = [
        {
          id: 1,
          sourceId: 1,
          text: 'Keep this',
          strength: 0.8,
          triaged: 1,
          lastReviewedAt: '2026-11-01T00:00:00Z',
        },
        {
          id: 2,
          sourceId: 1,
          text: 'Discarded',
          strength: 0.9,
          triaged: 2,
          lastReviewedAt: '2026-11-01T00:00:00Z',
        },
      ]
      const queue = resurfaceHighlights(highlights, today)
      expect(queue.some((h) => h.id === 2)).toBe(false)
      expect(queue.some((h) => h.id === 1)).toBe(true)
    })

    it('prioritizes unreviewed highlights (lastReviewedAt is null)', () => {
      const highlights: HighlightRow[] = [
        {
          id: 1,
          sourceId: 1,
          text: 'Reviewed recently',
          strength: 0.5,
          triaged: 0,
          lastReviewedAt: '2026-11-08T00:00:00Z',
        },
        {
          id: 2,
          sourceId: 1,
          text: 'Never reviewed',
          strength: 0.5,
          triaged: 0,
          lastReviewedAt: null,
        },
      ]
      const queue = resurfaceHighlights(highlights, today)
      expect(queue[0].id).toBe(2) // Never reviewed gets highest priority
    })

    it('applies 1.25x triage boost to kept highlights (triaged === 1)', () => {
      const highlights: HighlightRow[] = [
        {
          id: 1,
          sourceId: 1,
          text: 'Untriaged',
          strength: 0.5,
          triaged: 0,
          lastReviewedAt: '2026-10-25T00:00:00Z',
        },
        {
          id: 2,
          sourceId: 1,
          text: 'Kept',
          strength: 0.5,
          triaged: 1,
          lastReviewedAt: '2026-10-25T00:00:00Z',
        },
      ]
      const queue = resurfaceHighlights(highlights, today)
      expect(queue[0].id).toBe(2)
      expect(queue[0].weight).toBeGreaterThan(queue[1].weight)
    })
  })

  describe('triage decisions and passive seen bumps', () => {
    const today = new Date('2026-11-09T12:00:00Z')
    const highlight: HighlightRow = {
      id: 5,
      sourceId: 2,
      text: 'Long term retention benefits of testing',
      strength: 0.5,
      triaged: 0,
      lastReviewedAt: null,
    }

    it('increases strength and marks triaged=1 on keep', () => {
      const updated = triageUpdate(highlight, 'keep', today)
      expect(updated.triaged).toBe(1)
      expect(updated.strength).toBeCloseTo(0.65)
      expect(updated.lastReviewedAt).toBe(today.toISOString())
    })

    it('collapses strength and marks triaged=2 on discard', () => {
      const updated = triageUpdate(highlight, 'discard', today)
      expect(updated.triaged).toBe(2)
      expect(updated.strength).toBeCloseTo(0.125)
    })

    it('applies passive bump on resurfaceSeen without changing triage status', () => {
      const bumped = resurfaceSeen(highlight, today)
      expect(bumped.triaged).toBe(0)
      expect(bumped.strength).toBeCloseTo(0.55)
    })
  })

  describe('extractHighlightCandidates (heuristic cue-phrase scoring)', () => {
    it('scores and extracts sentences containing definition and causal cues', () => {
      const text = `
        Active recall is defined as retrieving information from memory without looking at the answer.
        This matters because retrieval forces structural reorganization in neural pathways.
        A short filler.
        Research shows that testing produces significantly higher retention than passive review.
      `
      const candidates = extractHighlightCandidates(text, 5)
      expect(candidates.length).toBeGreaterThanOrEqual(2)
      expect(candidates.some((c) => c.includes('is defined as'))).toBe(true)
      expect(candidates.some((c) => c.includes('Research shows'))).toBe(true)
    })

    it('filters out sentences that are too short or overly long', () => {
      const tooShort = 'Too short.'
      const candidates = extractHighlightCandidates(tooShort, 5)
      expect(candidates).toHaveLength(0)
    })
  })

  describe('sourceToClozePrompt', () => {
    it('constructs guardrailed system and prompt instructions', () => {
      const { system, prompt } = sourceToClozePrompt('Dopamine reinforces behavioral loops.')
      expect(system).toContain('cloze deletion flashcards')
      expect(system).toContain('VERBATIM')
      expect(prompt).toContain('Dopamine reinforces behavioral loops.')
    })
  })
})

describe('HRS-001 daily chunk: invalid inputs and sentence aligned ends', () => {
  const words = (n: number, word = 'word') => Array.from({ length: n }, () => word).join(' ')

  it('chunks_2000_words_800_800_400', () => {
    const content = words(2000)
    const first = nextFragment({ content }, 800)
    expect(first.words).toBe(800)
    expect(first.nextPosition).toBeCloseTo(40, 10)
    const second = nextFragment({ content, position: first.nextPosition }, 800)
    expect(second.words).toBe(800)
    expect(second.nextPosition).toBeCloseTo(80, 10)
    const third = nextFragment({ content, position: second.nextPosition }, 800)
    expect(third.words).toBe(400)
    expect(third.nextPosition).toBe(100)
    expect(third.done).toBe(true)
  })

  it('fourth_call_empty_done', () => {
    const content = words(2000)
    const done = nextFragment({ content, position: 100 }, 800)
    expect(done.text).toBe('')
    expect(done.words).toBe(0)
    expect(done.done).toBe(true)
  })

  it('day_size_nan_uses_800', () => {
    // Replaces `day_size_nan_gives_nan_today`: a NaN setting used to produce a
    // chunk of NaN words and store NaN back as the position.
    const frag = nextFragment({ content: words(2000) }, Number.NaN)
    expect(frag.words).toBe(800)
    expect(Number.isNaN(frag.nextPosition)).toBe(false)
  })

  it('position_nan_reads_from_start', () => {
    const frag = nextFragment({ content: words(100), position: Number.NaN }, 10)
    expect(frag.fromWord).toBe(0)
    expect(frag.position).toBe(0)
  })

  it('position_150_clamped_to_100', () => {
    const frag = nextFragment({ content: words(100), position: 150 }, 10)
    expect(frag.fromWord).toBe(100)
    expect(frag.words).toBe(0)
    expect(frag.done).toBe(true)
  })

  it('fractional_day_size_floors', () => {
    expect(nextFragment({ content: words(100) }, 7.9).words).toBe(7)
  })

  it('chunk_ends_on_sentence_within_100_words', () => {
    // Ten word sentences, a 45 word day: the nearest sentence end is at 40.
    const content = Array.from({ length: 20 }, () => `${words(9)} end.`).join(' ')
    const frag = nextFragment({ content }, 45)
    expect(frag.words).toBe(40)
    expect(frag.text.trim().endsWith('end.')).toBe(true)
  })

  it('chunk_keeps_paragraph_breaks', () => {
    const content = `${words(50)}\n\n${words(50)}\n\n${words(50)}`
    const frag = nextFragment({ content }, 100)
    expect(frag.text).toContain('\n\n')
  })

  it('arabic_words_split_on_spaces', () => {
    const content = Array.from({ length: 40 }, () => 'كلمة').join(' ')
    const frag = nextFragment({ content }, 10)
    expect(frag.words).toBe(10)
    expect(frag.text.startsWith('كلمة')).toBe(true)
  })

  it('records the exact word offset so a resume point is not rounded', () => {
    const frag = nextFragment({ content: words(300) }, 17)
    expect(frag.positionWord).toBe(17)
  })
})

describe('HRS-002 queue: the once a day rules and bad dates', () => {
  const today = new Date('2026-11-30T12:00:00Z')
  const row = (over: Partial<HighlightRow>): HighlightRow => ({
    id: 1,
    sourceId: 1,
    text: 'a highlight',
    strength: 0.5,
    triaged: 0,
    ...over,
  })

  it('bad_date_treated_as_never_reviewed', () => {
    // Replaces `bad_date_nan_today`: one unparseable date used to make the
    // weight NaN and scramble the whole sort.
    const queue = resurfaceHighlights([row({ id: 1, lastReviewedAt: 'not a date' })], today)
    expect(Number.isNaN(queue[0]!.weight)).toBe(false)
    expect(queue[0]!.weight).toBeCloseTo(0.75, 10)
  })

  it('shown_today_not_eligible_again', () => {
    const queue = resurfaceHighlights([row({ id: 1, lastShownOn: '2026-11-30' })], today)
    expect(queue).toHaveLength(0)
  })

  it('shown_yesterday_is_eligible_again', () => {
    const queue = resurfaceHighlights([row({ id: 1, lastShownOn: '2026-11-29' })], today)
    expect(queue).toHaveLength(1)
  })

  it('snooze_removes_until_date', () => {
    expect(resurfaceHighlights([row({ id: 1, snoozedUntil: '2026-12-30' })], today)).toHaveLength(0)
    expect(resurfaceHighlights([row({ id: 1, snoozedUntil: '2026-11-29' })], today)).toHaveLength(1)
  })

  it('snoozeUntil gives the day it comes back', () => {
    expect(snoozeUntil(today, 7)).toBe('2026-12-07')
    expect(snoozeUntil(today, 90)).toBe('2027-02-28')
  })

  it('seen_bump_once_per_day', () => {
    const highlight = row({ id: 1, strength: 0.5 })
    expect(resurfaceSeen(highlight, today, '2026-11-30').strength).toBeCloseTo(0.5, 10)
    expect(resurfaceSeen(highlight, today, '2026-11-29').strength).toBeCloseTo(0.55, 10)
    expect(resurfaceSeen(highlight, today).strength).toBeCloseTo(0.55, 10)
  })

  it('future_review_time_clamped_to_zero_days', () => {
    const queue = resurfaceHighlights(
      [row({ id: 1, strength: 0.5, lastReviewedAt: '2026-12-10T00:00:00Z' })],
      today,
    )
    expect(queue[0]!.weight).toBeCloseTo(0.5, 10)
  })

  it('weights_nine_row_sample', () => {
    // Rule 2's sample, reproduced row for row. It is the evidence that settled
    // rule 11: id 9 is never reviewed at strength 0.1 and weighs 0.550, which is
    // only possible with the bonus applied to every never reviewed highlight.
    // The rule 11 threshold would give 0.05 and put it last.
    const daysAgo = (n: number): string =>
      new Date(today.getTime() - n * 24 * 60 * 60 * 1000).toISOString()
    const queue = resurfaceHighlights(
      [
        row({ id: 1, strength: 0.5, triaged: 0 }),
        row({ id: 2, strength: 1, triaged: 1, lastReviewedAt: today.toISOString() }),
        row({ id: 3, strength: 1, triaged: 0, lastReviewedAt: today.toISOString() }),
        row({ id: 4, strength: 0.5, triaged: 0, lastReviewedAt: daysAgo(14) }),
        row({ id: 5, strength: 0.5, triaged: 0, lastReviewedAt: daysAgo(28) }),
        row({ id: 6, strength: 0.9, triaged: 0, lastReviewedAt: daysAgo(60) }),
        row({ id: 7, strength: 0.5, triaged: 1, lastReviewedAt: daysAgo(3) }),
        row({ id: 8, strength: 0.5, triaged: 2 }),
        row({ id: 9, strength: 0.1, triaged: 0 }),
      ],
      today,
      10,
    )
    expect(queue.map((h) => h.id)).toEqual([2, 3, 1, 9, 7, 4, 5, 6])
    const weights = queue.map((h) => Number(h.weight.toFixed(3)))
    expect(weights).toEqual([1, 1, 0.75, 0.55, 0.539, 0.25, 0.125, 0.046])
  })

  it('tie_lower_id_first', () => {
    const queue = resurfaceHighlights(
      [
        row({ id: 5, lastReviewedAt: today.toISOString(), strength: 1, triaged: 1 }),
        row({ id: 2, lastReviewedAt: today.toISOString(), strength: 1, triaged: 1 }),
      ],
      today,
    )
    expect(queue.map((h) => h.id)).toEqual([2, 5])
  })
})

describe('HRS-003 extractor: Arabic, lowercase and counts', () => {
  const arabic =
    'التكرار المتباعد طريقة فعالة للتعلم. لأن الدماغ ينسى بسرعة تحتاج إلى مراجعة. لذلك نعود إلى المادة بعد فترات متزايدة.'
  const lowercase =
    'the spacing effect matters. because retrieval is hard it works better. therefore review early.'

  it('arabic_paragraph_split_into_three', () => {
    // Replaces `arabic_paragraph_one_candidate_today`: Arabic was never split
    // because the rule wanted a Latin capital after the stop.
    expect(splitSentencesForHighlights(arabic)).toHaveLength(3)
  })

  it('arabic_question_mark_ends_sentence', () => {
    const text = 'هل التكرار المتباعد مفيد؟ نعم لأنه يقوي الاستدعاء.'
    expect(splitSentencesForHighlights(text)).toHaveLength(2)
  })

  it('lowercase_text_split', () => {
    expect(splitSentencesForHighlights(lowercase)).toHaveLength(3)
  })

  it('max_negative_returns_none', () => {
    const text = 'Research shows a 30 percent gain. Because practice is hard.'
    expect(extractHighlightCandidates(text, -1)).toEqual([])
    expect(extractHighlightCandidates(text, 0)).toEqual([])
  })

  it('duplicate_extraction_creates_no_rows', () => {
    const text =
      'Research shows a 30 percent gain from spacing. Because practice is hard it feels slower.'
    const first = extractHighlightCandidates(text, 10)
    expect(first.length).toBeGreaterThan(0)
    expect(extractHighlightCandidates(text, 10, first)).toEqual([])
  })

  it('abbreviation_dr_does_not_split', () => {
    expect(splitSentencesForHighlights('We asked Dr. Smith about spacing today.')).toHaveLength(1)
  })

  it('english_sample_still_returns_its_cue_sentences', () => {
    const text =
      'The weather was mild and the room was quiet all morning. Research shows that spacing improves retention by 30 percent over rereading. The key idea is that difficulty is desirable because it forces retrieval. Therefore we conclude the principle always holds for most learners. Some readers prefer a printed page to a screen.'
    const found = extractHighlightCandidates(text, 8)
    expect(found).toHaveLength(3)
    expect(found[0]).toContain('Research shows')
  })
})
