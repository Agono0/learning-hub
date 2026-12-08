'use client'

/**
 * Completion audit on the course page (spec LMS-130, LMS-136). It shows the rule the course states
 * for "complete", runs an audit that recomputes from stored records, lists every item with the
 * records that decided it, and says plainly when the result is out of date. Course staff also set
 * the rule and read the log. Running an audit changes no learner record.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface AuditItemRow {
  key: 'lessons' | 'exam' | 'projects'
  met: boolean
  decidedBy: string[]
  detail: string
}
export interface AuditResultRow {
  status: 'no_rule' | 'no_learners' | 'done'
  message?: string
  complete?: boolean
  ruleVersion?: number
  items?: AuditItemRow[]
}
export interface AuditRow {
  id: number
  ranAt: number
  result: AuditResultRow
  stale: boolean
}
export interface RuleRow {
  version: number
  minLessonCompletion: number
  requireFinalExam: boolean
  examPassScore: number
  requireProjects: boolean
}
export interface LogRow {
  id: number
  at: number
  actorRole: string
  action: string
}

/** The audit result: per-item met or not met, the deciding records, and an out-of-date notice. */
export function AuditResultView({
  audit,
  t,
  locale,
}: {
  audit: AuditRow | null
  t: Translator
  locale?: string
}) {
  if (!audit) return <p className="text-sm text-faint">{t.t('l9.audit.none')}</p>
  const r = audit.result
  return (
    <div className="space-y-2" data-testid="audit-result">
      {audit.stale ? (
        <p role="alert" className="text-sm font-medium" data-testid="audit-stale">
          {t.t('l9.audit.stale')}
        </p>
      ) : null}
      <p className="text-xs text-faint">
        {t.t('l9.audit.ranAt')} {new Date(audit.ranAt).toLocaleString(t.locale)}
        {r.ruleVersion ? ` · ${t.t('l9.audit.ruleVersion')} ${r.ruleVersion}` : ''}
      </p>
      {r.status === 'no_rule' ? <p className="text-sm">{t.t('l9.audit.noRule')}</p> : null}
      {r.status === 'no_learners' ? <p className="text-sm">{t.t('l9.audit.noLearners')}</p> : null}
      {r.status === 'done' ? (
        <>
          <p className="text-sm font-semibold">
            {r.complete ? t.t('l9.audit.complete') : t.t('l9.audit.incomplete')}
          </p>
          <ul className="space-y-2">
            {(r.items ?? []).map((i) => (
              <li
                key={i.key}
                className="rounded-2xl border border-neutral-200 dark:border-white/10 p-3 text-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium">{t.t(`l9.audit.item.${i.key}`)}</span>
                  <span>{i.met ? t.t('l9.audit.met') : t.t('l9.audit.notMet')}</span>
                </div>
                <p className="text-xs text-faint">{i.detail}</p>
                <p className="text-xs text-faint">
                  {t.t('l9.audit.decidedBy')}{' '}
                  <bdi dir="ltr">{i.decidedBy.length ? i.decidedBy.join(', ') : '-'}</bdi>
                </p>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  )
}

export function CompletionAuditPanel({ courseId, locale }: { courseId: number; locale?: string }) {
  const t = useAppTranslator(locale)
  const [audit, setAudit] = useState<AuditRow | null>(null)
  const [rule, setRule] = useState<RuleRow | null>(null)
  const [log, setLog] = useState<LogRow[]>([])
  const [staff, setStaff] = useState(false)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [lessonPct, setLessonPct] = useState(100)
  const [needExam, setNeedExam] = useState(false)
  const [examPct, setExamPct] = useState(70)
  const [needProjects, setNeedProjects] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const res = await apiGet<{
        staff: boolean
        rule: RuleRow | null
        audit: AuditRow | null
        log: LogRow[]
      }>(`/api/curriculum/completion-audits?courseId=${courseId}`)
      setAudit(res.audit)
      setRule(res.rule)
      setStaff(Boolean(res.staff))
      setLog(res.log ?? [])
      if (res.rule) {
        setLessonPct(Math.round(res.rule.minLessonCompletion * 100))
        setNeedExam(res.rule.requireFinalExam)
        setExamPct(Math.round(res.rule.examPassScore * 100))
        setNeedProjects(res.rule.requireProjects)
      }
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  const send = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/curriculum/completion-audits', 'POST', payload)
      setNote(t.t(done))
      await refresh()
    } catch {
      setNote(t.t('l9.audit.err'))
    } finally {
      setBusy(false)
    }
  }

  const field =
    '[@media(pointer:coarse)]:min-h-11 w-24 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current'

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir} data-testid="completion-audit">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.audit.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.audit.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {staff ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            void send(
              {
                action: 'setRule',
                courseId,
                minLessonCompletion: lessonPct / 100,
                requireFinalExam: needExam,
                examPassScore: examPct / 100,
                requireProjects: needProjects,
              },
              'l9.audit.ruleSaved',
            )
          }}
        >
          <p className="text-sm font-medium">
            {rule ? `${t.t('l9.audit.rule')} ${rule.version}` : t.t('l9.audit.noRuleYet')}
          </p>
          <label className="flex flex-wrap items-center gap-2 text-xs text-faint">
            {t.t('l9.audit.lessonPct')}
            <input
              type="number"
              min={0}
              max={100}
              value={lessonPct}
              onChange={(e) => setLessonPct(Number(e.target.value))}
              className={field}
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-faint [@media(pointer:coarse)]:min-h-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={needExam}
              onChange={(e) => setNeedExam(e.target.checked)}
            />
            {t.t('l9.audit.needExam')}
          </label>
          <label className="flex flex-wrap items-center gap-2 text-xs text-faint">
            {t.t('l9.audit.examPct')}
            <input
              type="number"
              min={0}
              max={100}
              value={examPct}
              onChange={(e) => setExamPct(Number(e.target.value))}
              className={field}
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-faint [@media(pointer:coarse)]:min-h-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={needProjects}
              onChange={(e) => setNeedProjects(e.target.checked)}
            />
            {t.t('l9.audit.needProjects')}
          </label>
          <Button type="submit" disabled={busy}>
            {t.t('l9.audit.saveRule')}
          </Button>
        </form>
      ) : null}
      <Button
        type="button"
        disabled={busy}
        onClick={() => void send({ action: 'run', courseId }, 'l9.audit.ran')}
      >
        {t.t('l9.audit.run')}
      </Button>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.audit.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.audit.loadError')}
        </p>
      ) : (
        <AuditResultView audit={audit} t={t} locale={locale} />
      )}
      {staff ? (
        <div className="space-y-1" data-testid="audit-log">
          <h3 className="text-sm font-semibold">{t.t('l9.audit.logTitle')}</h3>
          {log.length === 0 ? (
            <p className="text-xs text-faint">{t.t('l9.audit.logEmpty')}</p>
          ) : (
            <ul className="space-y-1 text-xs text-faint">
              {log.map((l) => (
                <li key={l.id}>
                  <time dateTime={new Date(l.at).toISOString()}>
                    {new Date(l.at).toLocaleString(t.locale)}
                  </time>{' '}
                  {t.t(l.action === 'rule.set' ? 'l9.audit.log.rule' : 'l9.audit.log.run')} ·{' '}
                  {l.actorRole}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </Panel>
  )
}
