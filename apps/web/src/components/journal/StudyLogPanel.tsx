'use client'

/**
 * Journal study log (AMB-001.4 + AMB-900): the table of focus session
 * records with corrections and manual catch-up logging.
 *
 * Display rules come from AMB-907: seconds are the source of truth, and
 * minutes render rounded (rule 5) - under an hour as "45 min", at or over
 * an hour as "2 h 15 min". Sessions crossing midnight show under their
 * start date because the server filters on the stored local date (rule
 * 1/AMB-902 rule 6). Edits go through PATCH /api/sessions; a change to a
 * session older than 7 days returns `correction: true` and the row shows
 * a "corrected" badge (AMB-900 rule 4).
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { secondsToDisplayMinutes } from '@learning-hub/core/focus/stats-rules'
import { apiGet, apiSend } from '@/lib/transport'
import { formatAppClock } from '@/lib/format'
import { ReadOutcome } from '@/components/ReadOutcome'
import { readResultOf } from '@/lib/read-state'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { useConfirm } from '@/components/ui/use-confirm'
import { TemporalInput } from '@/components/ui/temporal-input'

interface SessionRow {
  id: string
  startedAt: string
  endedAt: string
  localDate: string
  plannedMinutes: number
  focusedSeconds: number
  breaks: number
  taskId: string | null
  taskLabel: string | null
  rating: number | null
  correctedAt: string | null
}

/** AMB-907 rule 5 wording: rounded minutes, hours spelled out past 60. */
function formatFocused(seconds: number): string {
  const minutes = secondsToDisplayMinutes(seconds)
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')} min`
}

/** HH:MM from an ISO timestamp, in the reader's own digits. */
function startTime(iso: string): string {
  const d = new Date(iso)
  return formatAppClock(d.getHours() * 60 + d.getMinutes())
}

const RATING_LABELS = ['', 'rough', 'ok', 'good', 'great', 'flow'] as const

export function StudyLogPanel() {
  const { t } = useAppTranslator()
  const { ask, confirmDialog } = useConfirm()
  const qc = useQueryClient()
  const tz = new Date().getTimezoneOffset()
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  // manual catch-up form state
  const [fDate, setFDate] = useState('')
  const [fStart, setFStart] = useState('')
  const [fMinutes, setFMinutes] = useState(25)
  const [fTask, setFTask] = useState('')
  const [fRating, setFRating] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const sessionsQ = useQuery({
    queryKey: ['sessions', 'log'],
    queryFn: () => apiGet<{ sessions: SessionRow[] }>(`/api/sessions?limit=100&tzOffset=${tz}`),
  })

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['sessions'] })
    void qc.invalidateQueries({ queryKey: ['metrics'] })
  }

  const edit = useMutation({
    mutationFn: (args: { id: string; rating: number | null }) =>
      apiSend<{ correction: boolean }>(`/api/sessions/${args.id}`, 'PATCH', {
        rating: args.rating,
      }),
    onSuccess: () => {
      setEditingId(null)
      invalidate()
    },
    onError: (e) => setError(writeFailureText(e, 'failure.what.change')),
  })

  const remove = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.studyLog'),
    mutationFn: (id: string) => apiSend(`/api/sessions/${id}`, 'DELETE'),
    onSuccess: invalidate,
  })

  const add = useMutation<unknown, Error, void>({
    mutationFn: async () => {
      // One running segment from the entered start + duration; the core
      // builder on the server recomputes focused seconds from it.
      const start = new Date(`${fDate}T${fStart}:00`)
      const end = new Date(start.getTime() + fMinutes * 60_000)
      return apiSend('/api/sessions', 'POST', {
        segments: [{ startedAt: start.toISOString(), endedAt: end.toISOString() }],
        plannedMinutes: fMinutes,
        breaks: 0,
        localDate: fDate,
        taskLabel: fTask || undefined,
        rating: fRating ?? undefined,
      })
    },
    onSuccess: () => {
      setAdding(false)
      setFTask('')
      setFRating(null)
      invalidate()
    },
    onError: (e) => setError(writeFailureText(e, 'failure.what.change')),
  })

  return (
    <div className="panel space-y-3">
      <div className="flex items-center justify-between">
        <p className="label">Study log</p>
        <button type="button" className="btn-ghost text-xs" onClick={() => setAdding((v) => !v)}>
          <Plus className="h-4 w-4" /> Log a session
        </button>
      </div>

      {adding && (
        <div className="space-y-2 rounded-xl border border-neutral-200/70 p-3 dark:border-(--hub-border)">
          <p className="text-xs text-tertiary">
            Catch up a session the timer missed. Times are your local time; the date you pick is the
            day the session counts toward, even across midnight.
          </p>
          <div className="flex flex-wrap gap-2">
            <TemporalInput
              type="date"
              className="input"
              value={fDate}
              onChange={(e) => setFDate(e.target.value)}
              aria-label={t('worklog.session.date.aria')}
            />
            <TemporalInput
              type="time"
              className="input"
              value={fStart}
              onChange={(e) => setFStart(e.target.value)}
              aria-label={t('worklog.session.startTime.aria')}
            />
            <input
              type="number"
              className="input w-24"
              min={1}
              max={720}
              value={fMinutes}
              onChange={(e) => setFMinutes(Number(e.target.value))}
              aria-label={t('worklog.session.minutes.aria')}
            />
            <input
              type="text"
              className="input min-w-40 flex-1"
              placeholder="Task (optional)"
              value={fTask}
              onChange={(e) => setFTask(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setFRating(fRating === r ? null : r)}
                  className={`rounded-lg px-2 py-1 text-xs ${fRating === r ? 'bg-hub-accent/10 text-ac-text ring-1 ring-(--ac-strong)' : 'text-tertiary hover:bg-hub-accent/5'}`}
                  title={RATING_LABELS[r]}
                >
                  {r}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn text-xs"
              disabled={!fDate || !fStart || fMinutes < 1 || add.isPending}
              onClick={() => add.mutate()}
            >
              Save session
            </button>
          </div>
        </div>
      )}

      {error && (
        <p dir="auto" className="text-xs text-status-warning-text">
          {error}
        </p>
      )}

      <ReadOutcome
        state={readResultOf(sessionsQ)}
        onRetry={() => void sessionsQ.refetch()}
        what={t('failure.what.studySessions')}
        loading={<p className="text-sm text-tertiary">Loading…</p>}
        isEmpty={(answer) => answer.sessions.length === 0}
        empty={
          <p className="text-sm text-tertiary">{t('worklog.sessions.empty')}</p>
        }
      >
        {(answer) => (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-start text-sm [&_td]:pe-3 [&_th]:pe-3 [&_th]:text-start">
              <thead>
                <tr className="text-start text-xs text-tertiary">
                  <th className="py-1 font-medium">Date</th>
                  <th className="py-1 font-medium">Start</th>
                  <th className="py-1 font-medium">Focused</th>
                  <th className="py-1 font-medium">Planned</th>
                  <th className="py-1 font-medium">Task</th>
                  <th className="py-1 font-medium">Rating</th>
                  <th className="py-1 font-medium" aria-label="actions" />
                </tr>
              </thead>
              <tbody>
                {answer.sessions.map((s) => (
                  <tr
                    key={s.id}
                    className="border-t border-neutral-200/60 dark:border-(--hub-border)"
                  >
                    <td className="py-1.5">
                      {s.localDate}
                      {s.correctedAt && (
                        <span
                          className="ms-1 rounded bg-amber-500/10 px-1 text-10 text-status-warning-text"
                          title={t('worklog.sessions.editedAfterWindow')}
                        >
                          corrected
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 tabular-nums">{startTime(s.startedAt)}</td>
                    <td className="py-1.5 font-medium">{formatFocused(s.focusedSeconds)}</td>
                    <td className="py-1.5 text-tertiary">{s.plannedMinutes} min</td>
                    <td className="max-w-32 truncate py-1.5">{s.taskLabel ?? '—'}</td>
                    <td className="py-1.5">
                      {editingId === s.id ? (
                        <span className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((r) => (
                            <button
                              key={r}
                              type="button"
                              className={`rounded px-1 text-xs ${s.rating === r ? 'bg-hub-accent/10 text-ac-text' : 'text-tertiary hover:bg-hub-accent/5'}`}
                              onClick={() => edit.mutate({ id: s.id, rating: r })}
                            >
                              {r}
                            </button>
                          ))}
                        </span>
                      ) : (
                        (s.rating ?? '—')
                      )}
                    </td>
                    <td className="py-1.5 text-end">
                      <button
                        type="button"
                        className="btn-ghost p-1 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
                        aria-label={t('worklog.session.editRating.aria')}
                        onClick={() => setEditingId(editingId === s.id ? null : s.id)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        className="btn-ghost p-1 text-status-warning-text h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
                        aria-label={t('worklog.session.delete.aria')}
                        onClick={() => {
                          void ask({
                            title: t('destructive.journal.session.title'),
                            confirmLabel: t('destructive.confirm.delete'),
                            cancelLabel: t('destructive.confirm.cancel'),
                            destructive: true,
                          }).then((ok) => {
                            if (ok) remove.mutate(s.id)
                          })
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ReadOutcome>
      {confirmDialog}
    </div>
  )
}
