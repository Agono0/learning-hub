'use client'

/**
 * Handing work in and keeping the receipt (spec LMS-091, LMS-092). The composer shows the characters
 * left, says plainly when the work was not submitted, and after a send shows the time, the reference
 * and the short checksum the learner can quote. Logical CSS mirrors the panel in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface SubmissionView {
  id: number
  assignmentId: number
  userId: string
  text: string | null
  files: { name: string; bytes: number }[]
  checksum: string
  reference: string
  submittedAt: number
  late: boolean
  deletedAt: number | null
}

export interface VersionRow {
  id: number
  versionNo: number
  submittedAt: number
  graded: boolean
  label: string
}

export interface ReceiptView {
  reference: string
  submittedAt?: number
  checksumShort?: string
  late?: boolean
  line: string
}

/** One plain line for a refusal. The server names the rule, the panel words it. */
export function submissionErrorKey(code: unknown): string {
  if (code === 'empty') return 'l9.sub.err.empty'
  if (code === 'too_long') return 'l9.sub.err.long'
  if (code === 'too_many_files' || code === 'too_large' || code === 'submission_too_large')
    return 'l9.sub.err.files'
  if (code === 'not_enrolled') return 'l9.sub.err.notEnrolled'
  if (code === 'too_many_files' || code === 'too_large' || code === 'submission_too_large')
    return 'l9.sub.err.files'
  // The codes the submission and assignment routes send (packages/core/src/assignments and the
  // submissions handlers). Before this they fell through to the generic line, so a closed
  // assignment and an already-turned-in one read as "that did not send, try again" - advice that
  // cannot work for either.
  if (code === 'assignment_closed') return 'l9.sub.err.closed'
  if (code === 'turn_in.exists') return 'l9.sub.err.exists'
  if (code === 'submission.opened') return 'l9.sub.err.opened'
  if (code === 'submission.consent') return 'l9.sub.err.consent'
  if (code === 'submission.private') return 'l9.sub.err.private'
  if (code === 'submission.withdrawn') return 'l9.sub.err.withdrawn'
  if (code === 'split') return 'l9.sub.err.split'
  if (code === 'split.members') return 'l9.sub.err.splitMembers'
  if (code === 'split.weights') return 'l9.sub.err.splitWeights'
  if (code === 'submission.teacher_only') return 'l9.sub.err.teacherOnly'
  if (code === 'submission.members_only') return 'l9.sub.err.membersOnly'
  return 'l9.sub.err.generic'
}

/** The version list: every submission with its time and which one is graded (LMS-093 rule 7). */
export function VersionList({ versions, t }: { versions: VersionRow[]; t: Translator }) {
  if (versions.length === 0) {
    return (
      <p className="text-xs text-faint" data-testid="version-list-empty">
        {t.t('l9.ver.empty')}
      </p>
    )
  }
  return (
    <ul className="space-y-1" data-testid="version-list">
      {versions.map((version) => (
        <li key={version.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>
            {t.t('l9.ver.version')} {version.versionNo}
          </span>
          <span className="text-faint">
            {new Date(version.submittedAt).toISOString()}
            {version.graded ? ` · ${t.t('l9.ver.graded')}` : ''}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** The receipt card: the same facts the learner saw at submit time. */
export function ReceiptCard({ receipt, t }: { receipt: ReceiptView; t: Translator }) {
  return (
    <div
      className="space-y-1 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur"
      data-testid="receipt"
    >
      <p className="text-sm font-medium">
        {t.t('l9.sub.receipt')}: {receipt.reference}
      </p>
      <p className="text-xs text-faint">{receipt.line}</p>
      <p className="text-xs text-faint">
        {receipt.late ? t.t('l9.sub.late') : t.t('l9.sub.onTime')} · {t.t('l9.sub.copyLine')}
      </p>
    </div>
  )
}

export function CourseSubmissionPanel({
  assignmentId,
  locale,
}: {
  assignmentId: number | null
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [submission, setSubmission] = useState<SubmissionView | null>(null)
  const [receipt, setReceipt] = useState<ReceiptView | null>(null)
  const [versions, setVersions] = useState<VersionRow[]>([])
  const [text, setText] = useState('')
  const [files, setFiles] = useState<{ name: string; bytes: number }[]>([])
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [lookup, setLookup] = useState('')
  const [found, setFound] = useState<ReceiptView | null>(null)

  const refresh = useCallback(async () => {
    if (assignmentId === null) return
    try {
      const res = await apiGet<{
        submission: SubmissionView | null
        receipt: ReceiptView | null
        versions: VersionRow[]
      }>(`/api/curriculum/submissions?assignmentId=${assignmentId}`)
      setSubmission(res.submission)
      setReceipt(res.receipt)
      setVersions(res.versions ?? [])
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [assignmentId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  const send = async () => {
    setBusy(true)
    try {
      const res = await apiSend<{
        submission: { reference: string; submittedAt: number; late: boolean; checksumShort: string }
      }>('/api/curriculum/submissions', 'POST', { action: 'submit', assignmentId, text, files })
      setReceipt({
        reference: res.submission.reference,
        submittedAt: res.submission.submittedAt,
        checksumShort: res.submission.checksumShort,
        late: res.submission.late,
        line: `${res.submission.reference} · ${new Date(res.submission.submittedAt).toISOString()} · checksum ${res.submission.checksumShort}`,
      })
      setNote(t.t('l9.sub.received'))
      setText('')
      setFiles([])
      await refresh()
    } catch (err) {
      setNote(
        (err as { detail?: { code?: string } })?.detail?.code === undefined
          ? t.t('l9.sub.notSubmitted')
          : t.t(submissionErrorKey((err as { detail?: { code?: string } }).detail?.code)),
      )
    } finally {
      setBusy(false)
    }
  }

  const find = async () => {
    try {
      const res = await apiGet<{ receipt: ReceiptView }>(
        `/api/curriculum/submissions?reference=${encodeURIComponent(lookup.trim())}`,
      )
      setFound(res.receipt)
      setNote(null)
    } catch {
      setFound(null)
      setNote(t.t('l9.sub.unknown'))
    }
  }

  if (assignmentId === null) return null
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.sub.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.sub.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.sub.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.sub.error')}
        </p>
      ) : (
        <>
          {receipt ? <ReceiptCard receipt={receipt} t={t} /> : null}
          {submission === null ? <p className="text-xs text-faint">{t.t('l9.sub.none')}</p> : null}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void send()
            }}
            className="space-y-2"
          >
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.sub.text')}
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                maxLength={20_000}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              />
            </label>
            <p className="text-xs text-faint">
              {t.t('l9.sub.remaining', { n: 20_000 - text.length })}
            </p>
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.sub.files')}
              <input
                type="file"
                multiple
                onChange={(e) =>
                  setFiles(
                    Array.from(e.target.files ?? []).map((file) => ({
                      name: file.name,
                      bytes: file.size,
                    })),
                  )
                }
                className="w-full text-sm"
              />
            </label>
            <Button type="submit" disabled={busy}>
              {t.t(busy ? 'l9.sub.submitting' : 'l9.sub.submit')}
            </Button>
          </form>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void find()
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
              {t.t('l9.sub.lookup')}
              <input
                value={lookup}
                onChange={(e) => setLookup(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              />
            </label>
            <Button type="submit" variant="secondary" disabled={!lookup.trim()}>
              {t.t('l9.sub.lookupAction')}
            </Button>
          </form>
          {found ? <ReceiptCard receipt={found} t={t} /> : null}
          <VersionList versions={versions} t={t} />
        </>
      )}
    </Panel>
  )
}
