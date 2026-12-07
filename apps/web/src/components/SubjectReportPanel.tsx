'use client'

/**
 * Reporting a group, a room or a person (spec SOC-2101 to SOC-2105). The sheet takes a subject, a
 * category and the ids of messages as evidence, never their text. Filing shows the receipt, which
 * says plainly that the reporter will not be told what action was taken. A report about a leader
 * says it went outside the group. Logical CSS properties mirror the sheet in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface SubjectReportView {
  id: string
  subjectKind: 'group' | 'room' | 'person'
  subjectId: string
  category: string
  note: string | null
  attachments: string[]
  routing: 'group' | 'moderation'
  state: 'open' | 'needs_information' | 'closed_with_action' | 'closed_without_action'
  closingReason: string | null
  createdAt: number
  closedAt: number | null
}

/** One plain line for a refusal. The server names the rule, the panel words it. */
export function subjectReportErrorKey(code: unknown): string {
  if (code === 'bad_subject') return 'l9.reports.err.subject'
  if (code === 'bad_category') return 'l9.reports.err.category'
  if (code === 'too_many_attachments') return 'l9.reports.err.attachments'
  if (code === 'too_many_open') return 'l9.reports.err.open'
  if (code === 'note_too_long') return 'l9.reports.err.note'
  if (code === 'not_moderator') return 'l9.reports.err.reader'
  return 'l9.reports.err.generic'
}

const STATE_KEY: Record<SubjectReportView['state'], string> = {
  open: 'l9.reports.state.open',
  needs_information: 'l9.reports.state.info',
  closed_with_action: 'l9.reports.state.action',
  closed_without_action: 'l9.reports.state.noAction',
}

export function ReportReceipt({ text, t }: { text: string; t: Translator }) {
  return (
    <p className="text-sm" role="status" data-testid="report-receipt">
      {t.t('l9.reports.receiptLabel')} {text}
    </p>
  )
}

export function SubjectReportPanel({
  guildId,
  alias,
  locale,
}: {
  guildId: number | null
  alias: string
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [subjectKind, setSubjectKind] = useState<'group' | 'room' | 'person'>('group')
  const [subjectId, setSubjectId] = useState('')
  const [category, setCategory] = useState('harassment')
  const [note, setNote] = useState('')
  const [attachmentText, setAttachmentText] = useState('')
  const [reports, setReports] = useState<SubjectReportView[]>([])
  const [receipt, setReceipt] = useState<string | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [noteLine, setNoteLine] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{ reports: SubjectReportView[] }>(`/api/social/reports`)
      // An answer without its list is a failed read, not an empty one: `reports.length` below would
      // throw and take the whole page down with it.
      if (!Array.isArray(res?.reports)) {
        setState('error')
        return
      }
      setReports(res.reports)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [alias])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await apiSend<{ receipt: string; notice: 'went_outside' | 'filed' }>(
        '/api/social/reports',
        'POST',
        {
          action: 'file',
          subjectKind,
          subjectId,
          category,
          note,
          attachments: attachmentText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
      )
      setReceipt(res.receipt)
      setNoteLine(
        res.notice === 'went_outside' ? t.t('l9.reports.wentOutside') : t.t('l9.reports.filed'),
      )
      setSubjectId('')
      setNote('')
      setAttachmentText('')
      await load()
    } catch (err) {
      setNoteLine(t.t(subjectReportErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  if (guildId === null) return null
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.reports.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.reports.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {noteLine}
      </p>
      {receipt ? <ReportReceipt text={receipt} t={t} /> : null}
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.reports.loading')}
        </p>
      ) : state === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.reports.error')}
        </p>
      ) : (
        <>
          <form onSubmit={submit} className="space-y-2">
            <div className="flex flex-wrap items-end gap-2">
              <label className="space-y-1 text-xs text-faint">
                {t.t('l9.reports.subject')}
                <select
                  value={subjectKind}
                  onChange={(e) => setSubjectKind(e.target.value as 'group' | 'room' | 'person')}
                  className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                >
                  <option value="group">{t.t('l9.reports.subject.group')}</option>
                  <option value="room">{t.t('l9.reports.subject.room')}</option>
                  <option value="person">{t.t('l9.reports.subject.person')}</option>
                </select>
              </label>
              <label className="field-grow space-y-1 text-xs text-faint">
                {t.t('l9.reports.subjectId')}
                <input
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  autoComplete="off"
                />
              </label>
              <label className="space-y-1 text-xs text-faint">
                {t.t('l9.reports.category')}
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                >
                  <option value="harassment">{t.t('l9.reports.category.harassment')}</option>
                  <option value="hate">{t.t('l9.reports.category.hate')}</option>
                  <option value="spam">{t.t('l9.reports.category.spam')}</option>
                  <option value="unsafe">{t.t('l9.reports.category.unsafe')}</option>
                  <option value="impersonation">{t.t('l9.reports.category.impersonation')}</option>
                  <option value="other">{t.t('l9.reports.category.other')}</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.reports.note')}
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                dir="auto"
                maxLength={1000}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              />
            </label>
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.reports.attachments')}
              <input
                value={attachmentText}
                onChange={(e) => setAttachmentText(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            <p className="text-xs text-faint">{t.t('l9.reports.attachmentsNote')}</p>
            <Button type="submit" disabled={busy || !subjectId.trim()}>
              {t.t('l9.reports.file')}
            </Button>
          </form>

          <section className="space-y-2">
            <h3 className="text-sm font-medium">{t.t('l9.reports.mine')}</h3>
            {reports.length === 0 ? (
              <p className="text-sm text-faint">{t.t('l9.reports.empty')}</p>
            ) : (
              <ul className="space-y-2">
                {reports.map((report) => (
                  <li
                    key={report.id}
                    className="space-y-1 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
                    data-testid="subject-report"
                  >
                    <p className="text-sm">
                      {t.t(`l9.reports.subject.${report.subjectKind}`)} · {report.subjectId}
                    </p>
                    <p className="text-xs text-faint">{t.t(STATE_KEY[report.state])}</p>
                    {report.closingReason ? (
                      // The closing reason is a moderator's own words, not a label: it keeps its own
                      // direction and is named, so it reads as someone's sentence rather than as
                      // part of the state line. The route stores free text, so there is nothing to
                      // translate here and nothing to map.
                      <p className="text-xs text-faint" dir="auto">
                        {t.t('l9.reports.closingReason')}: {report.closingReason}
                      </p>
                    ) : null}
                    <p className="text-xs text-faint">{report.id}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </Panel>
  )
}
