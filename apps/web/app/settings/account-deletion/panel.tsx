'use client'

/**
 * Account deletion (spec 22.17, REL-1901 to REL-1908).
 *
 * The screen states what will be removed and what will stay, with the counts the run will use, and
 * the date it will happen rather than a countdown (REL-1901 rules 1 to 3, REL-1903 rule 1). The
 * waiting period is one line of prose above the button, not a second confirmation dialog (REL-1901
 * rule 6). A request that is already open shows its date instead of the button (rule 7), a paused
 * request says so and still offers the cancel (REL-1908 rule 3), and the backup line is the one the
 * route generated from the configured window (REL-1906 rule 2).
 *
 * The per-table sentences come from the registry itself (`packages/db/src/deletion-inventory.ts`)
 * and are English in both locales: they are the data the run acts on, not interface copy.
 */
import { useCallback, useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
// Imported by path, not through the @/ui barrel: the barrel re-exports every HUD and every
// motion-using component, and this screen renders none of them. Through the barrel this route's
// eager graph carried motion-dom, framer-motion, tailwind-merge and clsx it never mounts.
import { Badge, Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { Button } from '@/ui/Button'
import { PageHeader } from '@/ui/PageHeader'
import { Panel } from '@/ui/Panel'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'

interface PlanLine {
  table: string
  count: number
  reason: string
}

interface DeletionPlanPayload {
  deletes: PlanLine[]
  anonymises: PlanLine[]
  keeps: PlanLine[]
  totals: { deleted: number; anonymised: number; kept: number }
}

interface DeletionState {
  request: {
    id: string
    scope: string
    scheduledFor: string
    state: string
  } | null
  plan: DeletionPlanPayload
  scheduledLine: string | null
  pauseStatement: string[]
  pause: { reason: string; raisedAt: string; resolveAfter: string } | null
  backupStatement: string
  noLegalHold: string
  scopes: string[]
}

/** The scope labels as literal calls, so the surface-lane gate can see every key this file paints. */
function scopeLabel(t: (key: string) => string, scope: string): string {
  switch (scope) {
    case 'reflection-text':
      return t('deletion.scope.reflection-text')
    case 'journal':
      return t('deletion.scope.journal')
    case 'learning-history':
      return t('deletion.scope.learning-history')
    default:
      return t('deletion.scope.account')
  }
}

export function AccountDeletionPanel({ locale }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  const [state, setState] = useState<DeletionState | null>(null)
  const [readFailed, setReadFailed] = useState<'error' | 'denied' | null>(null)
  const [scope, setScope] = useState('account')
  const [busy, setBusy] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [cancelled, setCancelled] = useState(false)

  const load = useCallback(() => {
    setReadFailed(null)
    apiGet<DeletionState & { ok: boolean }>('/api/deletion-requests')
      .then((body) => setState(body))
      .catch((error: { status?: number }) =>
        setReadFailed(error?.status === 401 || error?.status === 403 ? 'denied' : 'error'),
      )
  }, [])

  useEffect(load, [load])

  const schedule = async () => {
    setBusy(true)
    setRefusal(null)
    try {
      await apiSend('/api/deletion-requests', 'POST', { scope })
      load()
    } catch (error) {
      const code = (error as { code?: string })?.code
      setRefusal(code === 'request-already-open' ? 'conflict' : 'scope')
    } finally {
      setBusy(false)
    }
  }

  const cancel = async () => {
    if (!state?.request) return
    setBusy(true)
    try {
      await apiSend(`/api/deletion-requests/${state.request.id}/cancel`, 'POST', {})
      setCancelled(true)
      load()
    } catch {
      setRefusal('cancelFailed')
    } finally {
      setBusy(false)
    }
  }

  if (readFailed === 'denied') {
    return (
      <Panel>
        <Callout tone="warning" title={t('deletion.title')}>
          {t('deletion.denied')}
        </Callout>
      </Panel>
    )
  }

  if (readFailed === 'error') {
    return (
      <Panel>
        <Callout tone="danger" title={t('deletion.title')}>
          {t('deletion.error')}
        </Callout>
        <div className="mt-3">
          <Button variant="secondary" onClick={load}>
            {t('deletion.retry')}
          </Button>
        </div>
      </Panel>
    )
  }

  if (!state) {
    return (
      <Panel>
        <Skeleton className="h-6 w-56" />
        <p className="mt-3 text-sm text-secondary">{t('deletion.loading')}</p>
      </Panel>
    )
  }

  const { plan } = state
  const nothingToDelete = plan.totals.deleted === 0 && plan.totals.anonymised === 0

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        title={t('deletion.title')}
        subtitle={t('deletion.intro')}
        icon={<Trash2 className="h-5 w-5" />}
      />

      {state.pause ? (
        <Callout tone="warning" title={t('deletion.pause.title')}>
          {t('deletion.pause.body', { date: state.pause.resolveAfter })}
        </Callout>
      ) : null}

      {nothingToDelete ? (
        <EmptyState title={t('deletion.empty')} />
      ) : (
        <>
          <Panel>
            <h2 className="text-sm font-semibold text-strong">{t('deletion.whatGoes')}</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {plan.deletes
                .filter((line) => line.count > 0)
                .map((line) => (
                  <li key={line.table} className="flex items-baseline justify-between gap-3">
                    <span className="text-sm text-secondary" dir="ltr">
                      {line.table}
                    </span>
                    <Badge>{t('deletion.count', { count: line.count })}</Badge>
                  </li>
                ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-tertiary">
              {t('deletion.totals', { deleted: plan.totals.deleted, kept: plan.totals.kept })}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-tertiary">{t('deletion.localCopy')}</p>
          </Panel>

          <Panel>
            <h2 className="text-sm font-semibold text-strong">{t('deletion.whatStays')}</h2>
            {plan.anonymises.length > 0 ? (
              <p className="mt-2 text-xs font-medium text-tertiary">{t('deletion.unattributed')}</p>
            ) : null}
            <ul className="mt-2 flex flex-col gap-2">
              {plan.anonymises
                .filter((line) => line.count > 0)
                .map((line) => (
                  <li key={line.table} className="flex items-baseline justify-between gap-3">
                    <span className="text-sm text-secondary" dir="ltr">
                      {line.table}
                    </span>
                    <Badge>{t('deletion.count', { count: line.count })}</Badge>
                  </li>
                ))}
              {plan.keeps
                .filter((line) => line.count > 0)
                .map((line) => (
                  <li key={line.table} className="flex flex-col gap-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-sm text-secondary" dir="ltr">
                        {line.table}
                      </span>
                      <Badge>{t('deletion.count', { count: line.count })}</Badge>
                    </span>
                    <span className="text-xs text-tertiary">{line.reason}</span>
                  </li>
                ))}
            </ul>
          </Panel>
        </>
      )}

      <Panel>
        <h2 className="text-sm font-semibold text-strong">{t('deletion.backup.title')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-secondary">{state.backupStatement}</p>
        <p className="mt-1 text-xs leading-relaxed text-tertiary">{state.noLegalHold}</p>
      </Panel>

      <Panel>
        <p className="text-sm leading-relaxed text-secondary">{t('deletion.graceNote')}</p>
        <ul className="mt-3 flex flex-col gap-1">
          {state.pauseStatement.map((line) => (
            <li key={line} className="text-xs leading-relaxed text-tertiary">
              {line}
            </li>
          ))}
        </ul>

        {state.request ? (
          <div className="mt-4 flex flex-col gap-3">
            <Callout tone="info" title={t('deletion.scope.label')}>
              {state.scheduledLine ??
                t('deletion.openRequest', { date: state.request.scheduledFor })}
            </Callout>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="secondary" onClick={cancel} disabled={busy}>
                {busy ? t('deletion.cancelling') : t('deletion.cancel')}
              </Button>
              <a
                className="inline-flex items-center justify-center rounded-xl border border-neutral-200 px-4 py-2 text-sm text-secondary dark:border-(--hub-border)"
                href="/api/deletion-requests/record"
              >
                {t('deletion.download')}
              </a>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-tertiary">
              {t('deletion.scope.label')}
              <select
                className="rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-sm text-strong dark:border-(--hub-border)"
                value={scope}
                onChange={(event) => setScope(event.target.value)}
              >
                {state.scopes.map((option) => (
                  <option key={option} value={option}>
                    {scopeLabel(t, option)}
                  </option>
                ))}
              </select>
            </label>
            <Button onClick={schedule} disabled={busy || nothingToDelete}>
              {busy ? t('deletion.confirming') : t('deletion.confirm')}
            </Button>
          </div>
        )}

        {cancelled ? (
          <p className="mt-3 text-sm text-secondary">{t('deletion.cancelled')}</p>
        ) : null}
        {refusal === 'conflict' ? (
          <p className="mt-3 text-sm text-secondary">{t('deletion.conflict')}</p>
        ) : null}
        {refusal === 'scope' ? (
          <p className="mt-3 text-sm text-secondary">{t('deletion.scope.refused')}</p>
        ) : null}
        {refusal === 'cancelFailed' ? (
          <p className="mt-3 text-sm text-secondary">{t('deletion.cancelFailed')}</p>
        ) : null}
        <p className="mt-3 text-xs leading-relaxed text-tertiary">{t('deletion.afterRun')}</p>
      </Panel>
    </div>
  )
}
