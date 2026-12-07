'use client'

/**
 * One exercise in practice mode: prompt → (optional hint) → answer →
 * confidence → Check (graded on the server) → feedback + explanation.
 *
 * Learning-science built in:
 * - the hint is opt-in, so the learner attempts retrieval first;
 * - "How sure are you?" feeds hypercorrection (confident errors are
 *   corrected best — Butterfield & Metcalfe 2001) and calibration stats;
 * - after answering, a "why?" prompt invites elaborative interrogation
 *   (Pressley et al. 1987) before moving on.
 */
import { useState } from 'react'
import { CheckCircle2, CircleDashed, Lightbulb, XCircle } from 'lucide-react'
import type { Exercise, GradeResult } from '@learning-hub/core/practice'
import { apiSend } from '@/lib/transport'
import { Badge } from '../Feedback'
import { Button } from '../Button'
import { Markdown } from '../Markdown'
import { cx } from '../cx'
import {
  ExerciseInput,
  defaultAnswer,
  isAnswerReady,
  toExamAnswer,
  type AnswerValue,
} from './inputs'
import { useExerciseT } from './use-exercise-t'
import { writeFailureText } from '@/lib/write-failure'

export interface PracticeResponse {
  result: GradeResult
  explanation: string | null
  review: { due: string; xpEarned: number; streak: number | null } | null
}

/** The scale an exercise's difficulty is read on: one dot per point, five in all. */
const DIFFICULTY_SCALE = 5

const TYPE_LABEL_KEY = {
  mcq: 'ux.type.mcq',
  multi: 'ux.type.multi',
  truefalse: 'ux.type.truefalse',
  numeric: 'ux.type.numeric',
  typein: 'ux.type.typein',
  cloze: 'ux.type.cloze',
  ordering: 'ux.type.ordering',
  parsons: 'ux.type.parsons',
  matching: 'ux.type.matching',
  categorize: 'ux.type.categorize',
  freetext: 'ux.type.freetext',
  code: 'ux.type.code',
} as const satisfies Record<Exercise['type'], string>

/** Days until a due date, phrased calmly ("tomorrow", "in 4 days"). */
function dueLabel(iso: string, t: ReturnType<typeof useExerciseT>['t']): string {
  const days = Math.round((new Date(iso).getTime() - Date.now()) / 86_400_000)
  if (days <= 0) return t('ux.due.today')
  if (days === 1) return t('ux.due.tomorrow')
  return t('ux.due.days', { count: days })
}

export function ExercisePractice({
  cardId,
  exercise,
  index,
  total,
  onAnswered,
  isPretest,
}: {
  cardId: number
  exercise: Exercise
  /** 1-based position in the lesson (for "2 of 6"). */
  index?: number
  total?: number
  onAnswered?: (response: PracticeResponse) => void
  isPretest?: boolean
}) {
  const t = useExerciseT()
  const [value, setValue] = useState<AnswerValue | undefined>(() => defaultAnswer(exercise))
  const [confidence, setConfidence] = useState<0 | 1>(1)
  const [showHint, setShowHint] = useState(false)
  const [response, setResponse] = useState<PracticeResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [startedAt] = useState(() => Date.now())

  const check = async () => {
    setBusy(true)
    setError(null)
    try {
      const r = await apiSend<PracticeResponse>('/api/curriculum/practice', 'POST', {
        cardId,
        answer: toExamAnswer(exercise, value),
        confidence,
        timeMs: Date.now() - startedAt,
        pretest: isPretest,
      })
      setResponse(r)
      onAnswered?.(r)
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.answer'))
    } finally {
      setBusy(false)
    }
  }

  const result = response?.result
  const tone = !result ? null : result.correct ? 'success' : result.score > 0 ? 'warning' : 'danger'

  return (
    <article className="panel space-y-4" aria-label={t.t('ux.exercise', { n: index ?? '' })}>
      <header className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
        <Badge tone="accent">{t.t(TYPE_LABEL_KEY[exercise.type])}</Badge>
        {isPretest && <Badge tone="neutral">{t.t('ux.pretest')}</Badge>}
        {index !== undefined && total !== undefined && (
          <span>{t.t('ux.ofTotal', { index, total })}</span>
        )}
        {exercise.difficulty && (
          <span
            aria-label={t.t('ux.difficulty', { n: exercise.difficulty, max: DIFFICULTY_SCALE })}
          >
            {'●'.repeat(exercise.difficulty)}
            {'○'.repeat(DIFFICULTY_SCALE - exercise.difficulty)}
          </span>
        )}
      </header>

      <Markdown>{exercise.prompt}</Markdown>

      {exercise.hint &&
        !response &&
        (showHint ? (
          <p className="flex items-start gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" /> {exercise.hint}
          </p>
        ) : (
          <button
            type="button"
            className="text-xs text-tertiary underline underline-offset-2"
            onClick={() => setShowHint(true)}
          >
            Need a hint? (try first — it helps you remember)
          </button>
        ))}

      <ExerciseInput
        exercise={exercise}
        value={value}
        onChange={setValue}
        disabled={Boolean(response) || busy}
      />

      {!response ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="radiogroup"
            aria-label={t.t('ux.howSureLong')}
            className="flex items-center gap-1 text-xs"
          >
            <span className="me-1 text-tertiary">{t.t('ux.howSure')}</span>
            {([1, 0] as const).map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={confidence === c}
                onClick={() => setConfidence(c)}
                className={cx(
                  'rounded-full px-3 py-1 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:px-4',
                  confidence === c
                    ? 'bg-indigo-600 text-white'
                    : 'bg-neutral-100 dark:bg-(--hub-panel-2)',
                )}
              >
                {c ? t.t('ux.sure') : t.t('ux.guessing')}
              </button>
            ))}
          </div>
          <Button onClick={check} loading={busy} disabled={!isAnswerReady(exercise, value)}>
            {t.t('ux.check')}
          </Button>
        </div>
      ) : (
        <div
          aria-live="polite"
          className={cx(
            'space-y-2 rounded-xl px-3 py-3 text-sm',
            tone === 'success' && 'bg-emerald-600/10',
            tone === 'warning' && 'bg-amber-500/10',
            tone === 'danger' && 'bg-rose-600/10',
          )}
        >
          <div className="flex items-center gap-2 font-medium">
            {result?.pending ? (
              <CircleDashed className="h-5 w-5" />
            ) : result?.correct ? (
              <CheckCircle2 className="h-5 w-5 text-status-success-text" />
            ) : (
              <XCircle className="h-5 w-5 text-danger-text" />
            )}
            {result?.pending
              ? t.t('ux.saved')
              : result?.correct
                ? t.t('ux.correct')
                : result && result.score > 0
                  ? t.t('ux.partly', { pct: Math.round(result.score * 100) })
                  : t.t('ux.notYet')}
            {response.review ? (
              <span className="ms-auto text-xs font-normal text-tertiary">
                {t.t('ux.nextReview', { when: dueLabel(response.review.due, t.t) })}
              </span>
            ) : isPretest ? (
              <span className="ms-auto text-xs font-medium text-indigo-400">
                {t.t('ux.primed')}
              </span>
            ) : null}
          </div>
          {/* the header already says "Correct" — don't repeat a bare "Correct." line */}
          {result?.feedback
            .filter((f) => f !== 'Correct.')
            .map((f, i) => (
              <p key={i}>{f}</p>
            ))}
          {response.explanation && (
            <Markdown className="border-t border-black/5 pt-2 dark:border-white/10">
              {response.explanation}
            </Markdown>
          )}
          {!result?.pending && <p className="text-xs text-tertiary">{t.t('ux.whyPrompt')}</p>}
        </div>
      )}
      {error && (
        <p dir="auto" role="alert" className="text-sm text-danger-text">
          {error}
        </p>
      )}
    </article>
  )
}
