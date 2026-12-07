'use client'

/**
 * A learner says a marked answer is wrong (spec 20.22 LMS-219).
 *
 * The report moves no mark by itself: `@learning-hub/core/courses/item-report` decides what a report
 * may change, and the route records it. Two things this control owes the learner: their answer is
 * kept as they wrote it, and an outcome reaches them once. So the panel reads their own outcomes on
 * mount and says one line per report the owner has decided, then marks it seen.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Flag, RotateCcw } from 'lucide-react'
import { ReadOutcome } from '@/components/ReadOutcome'
import { useReadResult } from '@/lib/read-state'
import { apiGet, apiSend } from '@/lib/transport'
import { readDeviceStorage } from '@/lib/device-storage'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, EmptyState, Panel, TextField } from '@/ui'

const WORKSPACE_KEY = 'pages-active-workspace'

const COPY = {
  en: {
    title: 'Report a wrong marked answer',
    body: 'The item, and the answer you think is right. The owner checks it; nothing about your marks changes until they decide.',
    final: 'A report cannot be withdrawn once it is sent.',
    item: 'Item id',
    answer: 'The answer you think is right',
    send: 'Send the report',
    sent: 'Report sent. You will hear the outcome here once.',
    error: 'The report could not be sent.',
    retry: 'Try again',
    outcomes: 'What the owner decided',
    none: 'No report of yours has been decided yet.',
    reports: 'your reports',
    itemProp: 'Item',
  },
  ar: {
    title: 'أبلغ عن إجابة مصححة خطأ',
    body: 'العنصر، والإجابة التي تراها صحيحة. يراجعها المالك، ولا يتغير شيء في درجاتك قبل قراره.',
    final: 'لا يمكن سحب البلاغ بعد إرساله.',
    item: 'معرّف العنصر',
    answer: 'الإجابة التي تراها صحيحة',
    send: 'أرسل البلاغ',
    sent: 'أُرسل البلاغ، وستقرأ النتيجة هنا مرة واحدة.',
    error: 'تعذّر إرسال البلاغ.',
    retry: 'حاول مرة أخرى',
    outcomes: 'قرار المالك',
    none: 'لم يُبتّ في أي بلاغ لك بعد.',
    reports: 'بلاغاتك',
    itemProp: 'العنصر',
  },
} as const

interface Outcome {
  report: { id: string; itemId: string; state: string }
  message: string
}

export function ReportWrongAnswer({ itemId: fixedItemId }: { itemId?: string }) {
  const locale = useStoredSetting<string>('language.locale') === 'ar' ? 'ar' : 'en'
  const copy = COPY[locale]

  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [itemId, setItemId] = useState(fixedItemId ?? '')
  const [answer, setAnswer] = useState('')

  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setWorkspaceId(readDeviceStorage(WORKSPACE_KEY))
  }, [])

  // The learner's own outcomes keep their read's outcome. The catch here used to set the list to
  // empty, so a read that failed drew "no report of yours has been decided yet" - a claim about the
  // owner's decisions that a failed read cannot make (#2854).
  const read = useReadResult<Outcome[]>(
    async () => {
      const result = await apiGet<{ outcomes: Outcome[] }>('/api/course-authoring', {
        workspaceId: workspaceId ?? undefined,
        view: 'learner',
      })
      // Each outcome is told once: mark it seen after it has been read here.
      for (const outcome of result.outcomes) {
        await apiSend(`/api/course-authoring?workspaceId=${workspaceId}`, 'POST', {
          action: 'itemReport.seen',
          id: outcome.report.id,
        })
      }
      return result.outcomes
    },
    workspaceId ?? '',
    { enabled: workspaceId !== null },
  )

  const send = useCallback(async () => {
    if (!workspaceId || itemId.trim() === '') return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await apiSend(`/api/course-authoring?workspaceId=${workspaceId}`, 'POST', {
        action: 'itemReport.send',
        itemId: itemId.trim(),
        answer: answer.trim(),
      })
      setNotice(copy.sent)
      setAnswer('')
      if (!fixedItemId) setItemId('')
    } catch {
      setError(copy.error)
    } finally {
      setBusy(false)
    }
  }, [workspaceId, itemId, answer, fixedItemId, copy.sent, copy.error])

  return (
    <Panel className="space-y-3">
      <div className="flex items-center gap-2">
        <Flag size={16} className="text-(--ac-strong) dark:text-(--ac-text)" />
        <p className="text-sm font-semibold">{copy.title}</p>
      </div>
      <p className="text-xs text-tertiary">{copy.body}</p>
      <p className="text-xs text-tertiary" data-testid="report-final">
        {copy.final}
      </p>
      {fixedItemId ? (
        // Mounted on an item view: the id is known, so the learner is told which item this is about
        // instead of being shown a field they cannot edit.
        <p className="text-xs text-tertiary" data-testid="report-item">
          {copy.itemProp}: <span dir="ltr">{fixedItemId}</span>
        </p>
      ) : (
        <TextField
          label={copy.item}
          value={itemId}
          onChange={(event) => setItemId(event.target.value.trim())}
        />
      )}
      <TextField
        label={copy.answer}
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
      />
      {notice && <Callout tone="success">{notice}</Callout>}
      {error && (
        <Callout tone="danger">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button variant="secondary" onClick={() => void send()} disabled={busy}>
              <RotateCcw size={14} /> {copy.retry}
            </Button>
          </div>
        </Callout>
      )}
      <Button disabled={busy || itemId.trim() === ''} onClick={() => void send()}>
        {copy.send}
      </Button>

      <div className="space-y-2 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
        <p className="text-xs font-semibold tracking-wide text-tertiary uppercase">
          {copy.outcomes}
        </p>
        <ReadOutcome
          state={read.state}
          what={copy.reports}
          onRetry={read.reload}
          empty={<EmptyState title={copy.none} />}
          isEmpty={(rows) => rows.length === 0}
        >
          {(rows) => (
            <ul className="space-y-1 text-sm">
              {rows.map((outcome) => (
                <li key={outcome.report.id} className="flex flex-wrap items-center gap-2">
                  <Badge>{outcome.report.state}</Badge>
                  <span>{outcome.message}</span>
                </li>
              ))}
            </ul>
          )}
        </ReadOutcome>
      </div>
    </Panel>
  )
}
