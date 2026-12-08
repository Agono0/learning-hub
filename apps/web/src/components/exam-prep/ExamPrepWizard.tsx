'use client'

import React, { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { Button, Callout, EmptyState, Panel, SelectField, TextField } from '@/ui'
import { ExamPrepPlanActions } from './ExamPrepPlanActions'
import {
  guidedPrepQuery,
  type ExamPrepResponse,
  type GuidedPrepInput,
  type PrepCourse,
  type PrepDeck,
} from './types'
import { writeFailureText } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import './exam-prep-lane-catalogs'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const STEPS = ['Exam', 'Materials', 'Pace', 'Preview']

/** Nothing is written on entry, step changes or preview generation. */
export function ExamPrepWizard({
  renderPreview,
}: {
  renderPreview: (result: ExamPrepResponse) => ReactNode
}) {
  const { t } = useAppTranslator()
  const [step, setStep] = useState(0)
  const [input, setInput] = useState<GuidedPrepInput>({
    examId: '',
    date: '',
    title: '',
    deckIds: [],
    perDay: '30',
    target: '85',
    rest: [],
  })
  const [courseId, setCourseId] = useState('')
  const [result, setResult] = useState<ExamPrepResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const exams = useQuery({
    queryKey: ['exam-prep', 'exams'],
    queryFn: () => apiGet<ExamPrepResponse>('/api/readiness'),
  })
  const decks = useQuery({
    queryKey: ['exam-prep', 'decks'],
    queryFn: () => apiGet<{ decks: PrepDeck[] }>('/api/decks'),
  })
  const courses = useQuery({
    queryKey: ['exam-prep', 'courses'],
    queryFn: () => apiGet<{ courses: PrepCourse[] }>('/api/curriculum/courses'),
  })
  // A 200 is not a payload: the selectors below render lists out of these two reads, so a body
  // without its list (a proxy, a partial deploy, a handler answering `{}`) is a failed read and
  // takes the same retry card a rejected request gets.
  const coursesShapeFailed = courses.data !== undefined && !Array.isArray(courses.data?.courses)
  const decksShapeFailed = decks.data !== undefined && !Array.isArray(decks.data?.decks)
  const update = (patch: Partial<GuidedPrepInput>) => {
    setInput((old) => ({ ...old, ...patch }))
    setResult(null)
    setError('')
  }
  const chosenExam = exams.data?.exams?.find((exam) => String(exam.id) === input.examId)

  function next() {
    setError('')
    if (step === 0) {
      if (input.examId && !chosenExam) {
        setError('Choose an available saved exam.')
        return
      }
      try {
        guidedPrepQuery({ ...input, deckIds: [1] })
      } catch (e) {
        setError(writeFailureText(e, 'failure.what.step'))
        return
      }
    }
    if (step === 1 && !input.deckIds.length) {
      setError('Choose at least one deck.')
      return
    }
    setStep((s) => s + 1)
  }

  async function preview() {
    setError('')
    try {
      const query = guidedPrepQuery(input)
      // Validate the current choices again, not a stale preview request.
      if (input.deckIds.some((id) => !decks.data?.decks?.some((deck) => deck.id === id)))
        throw new Error('A selected deck is no longer available. Choose your materials again.')
      setBusy(true)
      const response = await apiGet<ExamPrepResponse>('/api/exam-prep', query)
      if (!response.ok || !response.plan) throw new Error('The server did not return a plan.')
      setResult(response)
      setStep(3)
    } catch (e) {
      setError('Could not build the preview. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4" data-testid="guided-exam-prep">
      <Panel title="Build your exam plan">
        <p className="mb-3 text-sm opacity-80">
          Choose a deadline, choose the cards, then test a realistic pace. Previewing does not save
          anything. Switching planning modes resets this form.
        </p>
        <ol
          className="mb-4 flex flex-wrap gap-2 text-sm"
          aria-label={t('exam.profiles.planProgress')}
        >
          {STEPS.map((label, i) => (
            <li
              key={label}
              aria-current={step === i ? 'step' : undefined}
              className={`rounded-lg border px-3 py-2 ${step === i ? 'font-bold' : 'opacity-60'}`}
            >
              {i + 1}. {label}
            </li>
          ))}
        </ol>
        <h2 className="mb-3 font-semibold" tabIndex={-1}>
          {STEPS[step]}
        </h2>
        {step === 0 && (
          <div className="space-y-3">
            {exams.isPending && <p role="status">Loading saved exams...</p>}
            {exams.isError && (
              <Callout tone="warning">
                Saved exams could not load. You can still preview a new date.{' '}
                <Button variant="ghost" onClick={() => void exams.refetch()}>
                  Retry exams
                </Button>
              </Callout>
            )}
            <SelectField
              label="Use a saved exam"
              value={input.examId}
              onChange={(e) => update({ examId: e.target.value })}
            >
              <option value="">New exam date</option>
              {exams.data?.exams?.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  {exam.title} · {exam.date}
                </option>
              ))}
            </SelectField>
            {!input.examId && (
              <>
                <TextField
                  label="Exam title"
                  maxLength={120}
                  value={input.title}
                  onChange={(e) => update({ title: e.target.value })}
                />
                <TextField
                  label="Exam date"
                  type="date"
                  value={input.date}
                  onChange={(e) => update({ date: e.target.value })}
                />
                {courses.isError || coursesShapeFailed ? (
                  <Callout tone="warning">
                    Courses could not load. You can still preview without linking a course.{' '}
                    <Button variant="ghost" onClick={() => void courses.refetch()}>
                      Retry courses
                    </Button>
                  </Callout>
                ) : (
                  <SelectField
                    label="Course for this deadline (optional)"
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                  >
                    <option value="">No course link</option>
                    {courses.data?.courses?.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.title}
                      </option>
                    ))}
                  </SelectField>
                )}
                <p className="text-xs opacity-70">
                  A course link is saved only if you choose Save exam deadline after preview. It
                  does not select cards for you.
                </p>
              </>
            )}
            {chosenExam && (
              <p className="text-sm">
                Using {chosenExam.title}. This will not create another saved deadline.
              </p>
            )}
            <p className="text-xs opacity-70">
              Dates count through the end of the UTC day. The model supports deadlines up to 366
              days away.
            </p>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-3">
            <p className="text-sm">
              Select the decks you will study. Course linkage does not imply a deck mapping.
              Unselected decks stay out of this scenario.
            </p>
            {decks.isPending && <p role="status">Loading decks...</p>}
            {(decks.isError || decksShapeFailed) && (
              <Callout tone="danger">
                Could not load decks.{' '}
                <Button variant="ghost" onClick={() => void decks.refetch()}>
                  Retry decks
                </Button>
              </Callout>
            )}
            {Array.isArray(decks.data?.decks) && decks.data.decks.length === 0 && (
              <EmptyState title="No decks yet">
                Add or import cards on the Decks page, then return to plan.{' '}
                <a href="/decks" className="underline">
                  Open decks
                </a>
              </EmptyState>
            )}
            <fieldset className="grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2">
              <legend className="mb-2 text-sm font-medium">
                Study materials ({input.deckIds.length} selected, maximum 200)
              </legend>
              {decks.data?.decks?.map((deck) => (
                <label
                  key={deck.id}
                  className="flex min-h-11 items-center gap-2 rounded-lg border p-3 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={input.deckIds.includes(deck.id)}
                    disabled={!input.deckIds.includes(deck.id) && input.deckIds.length >= 200}
                    onChange={(e) =>
                      update({
                        deckIds: e.target.checked
                          ? [...input.deckIds, deck.id]
                          : input.deckIds.filter((id) => id !== deck.id),
                      })
                    }
                  />
                  <span className="min-w-0 break-words">{deck.name}</span>
                </label>
              ))}
            </fieldset>
            <Button variant="ghost" onClick={() => update({ deckIds: [] })}>
              Clear selection
            </Button>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label={t('exam.prep.perDay')}
                type="number"
                min={1}
                max={100}
                value={input.perDay}
                onChange={(e) => update({ perDay: e.target.value })}
              />
              <TextField
                label={t('exam.prep.targetRecall')}
                type="number"
                min={50}
                max={99}
                value={input.target}
                onChange={(e) => update({ target: e.target.value })}
              />
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Rest days (UTC)</legend>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day, i) => (
                  <label
                    key={day}
                    className="flex min-h-11 items-center gap-2 rounded-lg border px-3 py-0.5 [@media(pointer:coarse)]:min-h-11"
                  >
                    <input
                      type="checkbox"
                      checked={input.rest.includes(i)}
                      onChange={(e) =>
                        update({
                          rest: e.target.checked
                            ? [...input.rest, i]
                            : input.rest.filter((d) => d !== i),
                        })
                      }
                    />
                    {day}
                  </label>
                ))}
              </div>
            </fieldset>
            <Callout tone="neutral">
              Reviews are card answers, not minutes. New cards are outside this model. Recall is an
              estimate, not an exam score or a promise. No card due dates will change.
            </Callout>
          </div>
        )}
        {step === 3 && result && (
          <div className="space-y-2 text-sm">
            <p>
              {chosenExam?.title ?? input.title} · {chosenExam?.date ?? input.date}
            </p>
            <p>
              {input.deckIds
                .map(
                  (id) => decks.data?.decks?.find((deck) => deck.id === id)?.name ?? `Deck ${id}`,
                )
                .join(', ')}
            </p>
            <p>
              {input.perDay} reviews per study day · {input.target}% target recall · Rest:{' '}
              {input.rest.length
                ? [...input.rest]
                    .sort()
                    .map((d) => DAYS[d])
                    .join(', ')
                : 'none'}
            </p>
            <p className="opacity-70">
              This scenario is not saved. Returning to earlier steps clears the preview so stale
              cards are not offered.
            </p>
          </div>
        )}
        {error && (
          <div className="mt-3">
            <Callout tone="danger">{error}</Callout>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {step > 0 && (
            <Button
              variant="secondary"
              disabled={busy || saving}
              onClick={() => {
                setStep((s) => s - 1)
                setResult(null)
                setError('')
              }}
            >
              Back
            </Button>
          )}
          {step < 2 && <Button onClick={next}>Continue</Button>}
          {step === 2 && (
            <Button loading={busy} onClick={() => void preview()}>
              Build preview
            </Button>
          )}
        </div>
      </Panel>
      {step === 3 && result && (
        <>
          {renderPreview(result)}
          <ExamPrepPlanActions
            result={result}
            onSavingChange={setSaving}
            onExamSaved={(id) => setInput((old) => ({ ...old, examId: String(id) }))}
            newExam={
              input.examId
                ? null
                : {
                    title: input.title.trim(),
                    date: input.date,
                    ...(courseId ? { courseId: Number(courseId) } : {}),
                  }
            }
          />
        </>
      )}
    </div>
  )
}
