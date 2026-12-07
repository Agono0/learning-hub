'use client'

/**
 * The health check of the secrets a person keeps (spec 27.129, ENC-1228 to ENC-1231).
 *
 * The check runs here, in the browser, over values the person pastes in: nothing is sent, the
 * fingerprints live in memory for one run and the report is dropped when the screen is left or the
 * vault locks. The only thing stored is an accepted group, so a shared secret they know about stops
 * being listed.
 *
 * The rules live in `@learning-hub/core/vault`, the marks in `@/lib/vault-health-controller` and the
 * marks API, and the copy in the lane's catalog.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DEFAULT_AGE_DAYS,
  MIN_SECRET_LENGTH,
  clearedReport,
  failureCount,
  runHealthCheck,
  type HealthReport,
} from '@learning-hub/core/vault/index'
import { ShieldCheck, ShieldAlert, Sparkles } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useVaultWorkspaces } from '@/lib/vault-workspaces'
import { apiGet, apiSend } from '@/lib/transport'
import {
  groupNames,
  isClean,
  parseLines,
  reasonKey,
  reasonTone,
  summary,
} from '@/lib/vault-health-controller'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'

interface WorkspaceRow {
  id: string
  name: string
  slug: string
}

interface Mark {
  id: string
  groupKey: string
  itemIds: string[]
}

export function VaultHealthStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [workspaces, setWorkspaces] = useState<WorkspaceRow[] | null>(null)
  const [workspaceId, setWorkspaceId] = useState('')
  const [marks, setMarks] = useState<Mark[]>([])
  const [text, setText] = useState('')
  const [report, setReport] = useState<HealthReport | null>(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // True when the accepted-marks load failed: the page then does not know what was already accepted,
  // so it must say so and refuse to accept again rather than post a second mark for the same group.
  const [marksUnknown, setMarksUnknown] = useState(false)
  const signal = useRef<{ aborted: boolean }>({ aborted: false })

  // One source for what a vault is called: the same list and the same rule the erase screen uses.
  const vaultNames = useVaultWorkspaces()
  const sharedWorkspaces = vaultNames.workspaces

  useEffect(() => {
    if (!sharedWorkspaces) return
    setWorkspaces(sharedWorkspaces as WorkspaceRow[])
    setWorkspaceId((cur) => cur || (sharedWorkspaces[0]?.id ?? ''))
  }, [sharedWorkspaces])

  // The pasted list is plaintext the vault was protecting. Like the private vault, drop it (and the
  // report built from it) when the tab goes to the background, and stop a run still in flight.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState !== 'hidden') return
      signal.current.aborted = true
      setRunning(false)
      setText('')
      setReport(clearedReport())
    }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  const [marksAttempt, setMarksAttempt] = useState(0)
  const reloadMarks = useCallback(() => setMarksAttempt((n) => n + 1), [])

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void marksAttempt
    if (!workspaceId) return
    let alive = true
    apiGet<{ marks?: Mark[] }>('/api/vault/health/marks', { workspaceId })
      .then((body) => {
        if (!alive) return
        setMarks(body.marks ?? [])
        setMarksUnknown(false)
      })
      .catch(() => {
        if (!alive) return
        setMarks([])
        setMarksUnknown(true)
      })
    return () => {
      alive = false
    }
  }, [workspaceId, marksAttempt])

  const run = useCallback(async () => {
    const { items, bad } = parseLines(text)
    if (bad.length > 0) {
      setError('health.error.lines')
      return
    }
    if (items.length === 0) {
      setError('health.error.empty')
      return
    }
    setError(null)
    setRunning(true)
    signal.current = { aborted: false }
    try {
      const next = await runHealthCheck({
        items: items.map((line, index) => ({
          id: `line-${index + 1}`,
          name: line.name,
          secret: line.secret,
        })),
        nowMs: Date.now(),
        acceptedGroupKeys: marks.map((m) => m.groupKey),
        signal: signal.current,
      })
      // A run that resolves after Cancel must not replace the report: the reader asked for it to stop.
      if (signal.current.aborted) return
      setReport(next)
    } catch {
      setError('health.error.run')
    } finally {
      setRunning(false)
    }
  }, [marks, text])

  const cancel = useCallback(() => {
    signal.current.aborted = true
    setRunning(false)
  }, [])

  const accept = useCallback(
    async (groupKey: string, itemIds: string[]) => {
      if (marksUnknown) {
        // Without the accepted marks this would post a second mark for a group already accepted.
        setError('health.error.marks')
        return
      }
      try {
        const mark = await apiSend<Mark>('/api/vault/health/marks', 'POST', {
          workspaceId,
          groupKey,
          itemIds,
        })
        setMarks((cur) => [...cur, mark])
        setReport((cur) =>
          cur
            ? {
                ...cur,
                flags: cur.flags.filter((f) => f.groupKey !== groupKey),
              }
            : cur,
        )
      } catch {
        setError('health.error.mark')
      }
    },
    [workspaceId, marksUnknown],
  )

  const counts = summary(report)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader title={t('health.title')} subtitle={t('health.subtitle')} />

      <GlassPanel as="section" radius={24} className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm">
            <span className="font-medium">{t('health.pick.workspace')}</span>
            <select
              className="rounded-xl border border-neutral-200 bg-neutral-50/60 px-2 py-1 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)/40"
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
            >
              {(workspaces ?? []).map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
          <span className="text-xs text-tertiary">{t('health.marks', { n: marks.length })}</span>
        </div>

        <label className="mt-3 flex flex-col gap-1 text-sm">
          <span className="font-medium">{t('health.field.list')}</span>
          <textarea
            className="min-h-32 w-full rounded-2xl border border-neutral-200 bg-neutral-50/60 px-3 py-2 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-(--hub-border) dark:bg-(--hub-panel)/40"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setError(null)
            }}
            placeholder={t('health.field.listPlaceholder')}
            spellCheck={false}
            dir="ltr"
          />
          <span className="text-xs text-tertiary">{t('health.field.listHint')}</span>
        </label>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={() => void run()} disabled={running}>
            {running ? t('health.run.busy') : t('health.run.action')}
          </Button>
          {running ? (
            <Button variant="secondary" onClick={cancel}>
              {t('health.run.cancel')}
            </Button>
          ) : null}
          {report ? (
            <Button
              variant="ghost"
              onClick={() => {
                setReport(clearedReport())
                setText('')
              }}
            >
              {t('health.clear')}
            </Button>
          ) : null}
        </div>
        {error ? (
          <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
            {t(error)}
          </p>
        ) : null}
        {marksUnknown ? (
          <Callout tone="warning" title={t('health.marks.unknown.title')}>
            {t('health.marks.unknown.body')}
            <Button variant="ghost" size="sm" className="mt-2" onClick={reloadMarks}>
              {t('health.marks.unknown.retry')}
            </Button>
          </Callout>
        ) : null}
      </GlassPanel>

      {!report ? (
        <EmptyState title={t('health.empty.title')}>
          <p>{t('health.empty.body', { length: MIN_SECRET_LENGTH, days: DEFAULT_AGE_DAYS })}</p>
        </EmptyState>
      ) : isClean(report) ? (
        <Callout tone="success" title={t('health.clean.title')}>
          <span>{t('health.clean.body', { n: report.checked })}</span>
        </Callout>
      ) : (
        <>
          <GlassPanel as="section" radius={16} className="p-3 sm:p-4" aria-live="polite">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="size-4 text-tertiary" aria-hidden />
              <p className="text-sm font-medium">
                {t('health.summary', { n: failureCount(report) })}
              </p>
              <Badge tone="danger">{t('health.count.reused', { n: counts.reused })}</Badge>
              <Badge tone="warning">{t('health.count.weak', { n: counts.weak })}</Badge>
              <Badge tone="neutral">{t('health.count.old', { n: counts.old })}</Badge>
            </div>
            {report.skipped > 0 ? (
              <p className="mt-1 text-xs text-tertiary">
                {t('health.skipped', { n: report.skipped })}
              </p>
            ) : null}
          </GlassPanel>

          {report.groups.length > 0 ? (
            <GlassPanel as="section" radius={16} className="p-3 sm:p-4">
              <p className="text-sm font-medium">{t('health.groups.title')}</p>
              <ul className="mt-2 flex flex-col gap-2">
                {report.groups.map((group) => (
                  <li
                    key={group.key}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50/60 p-2 dark:border-(--hub-border) dark:bg-(--hub-panel)/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs text-secondary">{groupNames(group)}</p>
                      <p className="text-xs text-tertiary">
                        {t('health.groups.share', { n: group.itemIds.length })}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      onClick={() => void accept(group.key, group.itemIds)}
                    >
                      {t('health.groups.accept')}
                    </Button>
                  </li>
                ))}
              </ul>
            </GlassPanel>
          ) : null}

          <GlassPanel as="section" radius={16} className="p-3 sm:p-4">
            <p className="text-sm font-medium">{t('health.flags.title')}</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {report.flags.map((flag, index) => (
                <li
                  key={`${flag.itemId}-${flag.reason}-${index}`}
                  className="flex flex-wrap items-center gap-2 text-xs"
                >
                  <ShieldAlert
                    className="size-3.5 text-amber-600 dark:text-amber-400"
                    aria-hidden
                  />
                  <span className="text-secondary">{flag.name}</span>
                  <Badge tone={reasonTone(flag.reason)}>{t(reasonKey(flag.reason))}</Badge>
                </li>
              ))}
            </ul>
          </GlassPanel>
        </>
      )}

      <p className="flex items-center gap-1 text-xs text-tertiary">
        <ShieldCheck className="size-3.5" aria-hidden />
        {t('health.scope.note')}
      </p>
    </div>
  )
}
