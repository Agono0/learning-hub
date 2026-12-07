'use client'

import React, { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { apiSend } from '@/lib/transport'
import { Button, Callout, Panel, SelectField, TextField } from '@/ui'
import { reviewHref, weeklyTemplateInput, type ExamPrepResponse } from './types'
import { writeFailureText } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import './exam-prep-lane-catalogs'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
type Deadline = { title: string; date: string; courseId?: number }

/** Writes require their own visible button, never a preview side effect. */
export function ExamPrepPlanActions({
  result,
  newExam,
  onExamSaved,
  onSavingChange,
}: {
  result: ExamPrepResponse
  newExam: Deadline | null
  onExamSaved: (id: number) => void
  onSavingChange: (saving: boolean) => void
}) {
  const { t } = useAppTranslator()
  const qc = useQueryClient()
  const [minutes, setMinutes] = useState('180')
  const [restDay, setRestDay] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [saving, setSaving] = useState<'exam' | 'planner' | null>(null)
  const [saved, setSaved] = useState(false)
  const [examSaved, setExamSaved] = useState(false)
  const [error, setError] = useState('')
  const [uncertainExam, setUncertainExam] = useState(false)
  const firstDay = result.plan?.days?.find((day) => !day.rest && day.reviews?.length > 0)

  async function saveDeadline() {
    if (!newExam || saving || uncertainExam) return
    onSavingChange(true)
    setSaving('exam')
    setError('')
    try {
      const response = await apiSend<{ ok: boolean; exam: { id: number } }>(
        '/api/curriculum/exam',
        'POST',
        { action: 'set', ...newExam },
      )
      if (!response.ok || !Number.isSafeInteger(response.exam?.id))
        throw new Error('No saved deadline was returned.')
      setExamSaved(true)
      void qc.invalidateQueries({ queryKey: ['exam-prep', 'exams'] })
      void qc.invalidateQueries({ queryKey: ['study-plan'] })
      onExamSaved(response.exam.id)
    } catch {
      // This endpoint inserts rather than upserts. A lost response is not proof of failure.
      setUncertainExam(true)
      setError(
        'The deadline save could not be confirmed. Check Saved exam in Advanced before trying again, to avoid a duplicate deadline.',
      )
    } finally {
      setSaving(null)
      onSavingChange(false)
    }
  }

  async function saveTemplate() {
    if (saving || saved) return
    setError('')
    try {
      const body = weeklyTemplateInput(minutes, restDay)
      onSavingChange(true)
      setSaving('planner')
      const response = await apiSend<{ ok: boolean }>('/api/study-plan', 'POST', body)
      if (!response.ok) throw new Error('No save confirmation was returned.')
      setSaved(true)
      setConfirm(false)
      void qc.invalidateQueries({ queryKey: ['study-plan'] })
    } catch {
      setError(
        'Could not confirm the weekly template save. Open the planner to check its current state before retrying.',
      )
    } finally {
      setSaving(null)
      onSavingChange(false)
    }
  }

  function askToSave() {
    try {
      weeklyTemplateInput(minutes, restDay)
      setError('')
      setConfirm(true)
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.planChange'))
    }
  }

  return (
    <Panel title="Put the plan to use">
      <div className="space-y-4">
        {firstDay ? (
          <div>
            <a className="btn inline-flex" href={reviewHref(firstDay.reviews.map((r) => r.cardId))}>
              Study first planned day ({firstDay.date})
            </a>
            <p className="mt-2 text-xs opacity-70">
              Opens exactly that day's cards, in order. This can include future-due cards. You
              answer each card yourself; opening the link is not a completed review.
            </p>
          </div>
        ) : (
          <Callout tone="neutral">
            No review cards in this preview. Check your date, materials and study history before
            changing your weekly routine.
          </Callout>
        )}
        {newExam && !examSaved && (
          <div className="space-y-2 rounded-lg border p-3">
            <h3 className="font-medium">Keep this deadline (optional)</h3>
            <p className="text-sm">
              Save {newExam.title} on {newExam.date}
              {newExam.courseId ? ' linked to the course you selected' : ' without a course link'}.
              This saves only the deadline, not the review scenario. A course-linked deadline can
              influence future weekly planner builds.
            </p>
            <Button
              variant="secondary"
              disabled={!!saving || uncertainExam}
              loading={saving === 'exam'}
              onClick={() => void saveDeadline()}
            >
              Save exam deadline
            </Button>
          </div>
        )}
        {examSaved && (
          <p role="status">Exam deadline saved. It will be reused instead of inserted again.</p>
        )}
        <div className="space-y-3 rounded-lg border p-3">
          <h3 className="font-medium">Build a separate weekly template</h3>
          <Callout tone="warning">
            This replaces your saved weekly template and includes ALL active courses, not only this
            exam or your selected decks. It uses saved course deadlines and current course progress.
            It does not save this day-by-day card scenario or change any review schedule.
          </Callout>
          {newExam && !examSaved && (
            <p className="text-sm">
              This preview's new deadline is not saved yet, so the weekly planner will not use it.
              Save the deadline first if you want it included.
            </p>
          )}
          <p className="text-sm">
            Set your total weekly study time separately. Card reviews per day cannot be converted to
            minutes. The weekly template supports one rest day, independent of this scenario's rest
            days.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Total study minutes per week"
              type="number"
              min={30}
              max={3000}
              value={minutes}
              disabled={!!saving || saved}
              onChange={(e) => {
                setMinutes(e.target.value)
                setConfirm(false)
              }}
            />
            <SelectField
              label="Weekly template rest day"
              value={restDay}
              disabled={!!saving || saved}
              onChange={(e) => {
                setRestDay(e.target.value)
                setConfirm(false)
              }}
            >
              <option value="">No fixed rest day</option>
              {DAYS.map((day, i) => (
                <option key={day} value={i}>
                  {day}
                </option>
              ))}
            </SelectField>
          </div>
          {!saved && !confirm && (
            <Button variant="secondary" disabled={!!saving} onClick={askToSave}>
              Review weekly template change
            </Button>
          )}
          {confirm && !saved && (
            <div
              className="space-y-2"
              role="group"
              aria-label={t('exam.profiles.confirmTemplate')}
            >
              <p className="text-sm font-medium">
                Replace the saved template with {minutes} minutes per week for all active courses?
                Rest day: {restDay === '' ? 'none' : DAYS[Number(restDay)]}.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={!!saving}
                  loading={saving === 'planner'}
                  onClick={() => void saveTemplate()}
                >
                  Replace weekly template
                </Button>
                <Button variant="ghost" disabled={!!saving} onClick={() => setConfirm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
          {saved && (
            <p role="status">Weekly template saved. Your exam review scenario remains a preview.</p>
          )}
          <a href="/planner" className="inline-flex min-h-11 items-center underline">
            Open weekly planner
          </a>
        </div>
        {error && (
          <div>
            <Callout tone="danger">{error}</Callout>
          </div>
        )}
      </div>
    </Panel>
  )
}
