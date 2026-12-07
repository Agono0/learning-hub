'use client'

/**
 * The operator console's read-only areas and its break-glass panel (WS-2 and OPS-1, spec 15.13,
 * spec 15.18 BGL-001/BGL-002, spec 27.18).
 *
 * The areas come from `/api/operator/areas`, which assembles the rule modules through
 * `core/operator/areas`: backups and the restore-drill cadence, duplicating, offboarding, the
 * runbook check against the job registry, sign-in history, retention settings, the service-key
 * inventory, the support-session limits and the leak classification. The screen renders what the
 * route returns and adds nothing of its own.
 *
 * What the screen never shows: a secret value, a key, a ciphertext or any user content. The areas
 * carry no field that could hold one - the service-key area is kinds, locations and rotation
 * periods, and the break-glass panel opens a grant and shows the recorded log, while
 * `core/operator/grants` refuses a secret read whatever the reason.
 */
import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LoadFailure } from '@/ui/LoadFailure'

interface AreasPayload {
  areas: {
    backups: {
      scheduleText: string
      drillCadenceDays: number
      drill: { due: boolean; daysSince: number | null; note: string }
      screen: { lastSuccess: { at: string; bytes: number } | null }
    }
    duplicateWorkspace: {
      alwaysCarried: readonly string[]
      neverCarried: readonly string[]
      boundaries: { note: string }
    }
    offboarding: { steps: readonly string[]; purposes: Record<string, string> }
    runbooks: {
      jobs: number
      runbooks: number
      check: { ok: boolean; missing?: readonly string[] }
    }
    signinHistory: {
      retentionDays: number
      notes: { retention: string; start: string; gaps: string; deletion: string }
    }
    retention: {
      kinds: readonly string[]
      defaults: Record<string, number | string>
      normalized: { ok: boolean }
    }
    secrets: {
      coverage: { kindsWithoutARow: string[]; rowsMissingAFact: string[]; hybridRows: string[] }
      rotationSteps: readonly string[]
      rehearsal: { due: boolean; everyMonths: number }
    }
    support: {
      keyAccess: { keyTables: readonly string[] }
      refusals: readonly string[]
    }
    incidents: {
      classification: readonly { kind: string; incident: boolean; personNotice: boolean }[]
    }
    breakGlass: { reasons: readonly string[]; maxHours: number }
  }
}

interface GrantRow {
  id: string
  operatorId: string
  approverId: string
  reason: string
  openedAt: string
  expiresAt: string
  summary: { used: boolean }
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="text-sm">
      <span className="font-medium">{label}: </span>
      {children}
    </p>
  )
}

export function OperatorAreas() {
  const { t } = useAppTranslator()
  const [workspaces, setWorkspaces] = useState<{ id: string; name: string }[]>([])
  const [workspaceId, setWorkspaceId] = useState('')
  const [payload, setPayload] = useState<AreasPayload | null>(null)
  const [grants, setGrants] = useState<GrantRow[]>([])
  const [reasons, setReasons] = useState<readonly string[]>([])
  const [maxHours, setMaxHours] = useState(8)
  const [reason, setReason] = useState('')
  const [hours, setHours] = useState(1)
  const [approverId, setApproverId] = useState('')
  const [busy, setBusy] = useState(false)
  const [readingGrantId, setReadingGrantId] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  // The two reads behind this panel keep their own error: a failed load is not an action that
  // was refused, and the retry has to re-run the reads rather than clear a sentence (#3953).
  const [readError, setReadError] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)

  const load = useCallback(async (id: string) => {
    if (!id) return
    const [areasBody, grantsBody] = await Promise.all([
      apiGet<AreasPayload>('/api/operator/areas', { workspaceId: id }),
      apiGet<{ grants: GrantRow[]; reasons: string[]; maxHours: number }>('/api/operator/grants', {
        workspaceId: id,
      }),
    ])
    setPayload(areasBody)
    setGrants(grantsBody.grants ?? [])
    setReasons(grantsBody.reasons ?? [])
    setMaxHours(grantsBody.maxHours ?? 8)
    setError('')
  }, [])

  // The failure can come from either read: the workspace list, or the areas and grants. The retry
  // calls both readers, so it covers whichever failed. Calling them beats a counter in the effect's
  // dependencies, which is a dependency the effect never reads: the hooks gate reports that as more
  // dependencies than necessary, and the counter bought nothing the call does not.
  const loadWorkspaces = useCallback(async () => {
    try {
      const body = await apiGet<{ workspaces: { id: string; name: string }[] }>('/api/workspaces')
      setWorkspaces(body.workspaces ?? [])
      setWorkspaceId((current) => current || body.workspaces?.[0]?.id || '')
    } catch {
      setError(t('s6ak.areas.loadError'))
    }
  }, [t, attempt])

  useEffect(() => {
    void loadWorkspaces()
  }, [loadWorkspaces])

  useEffect(() => {
    load(workspaceId).catch(() => setError(t('s6ak.areas.loadError')))
  }, [workspaceId, load, t])

  async function openBreakGlass() {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await apiSend('/api/operator/grants', 'POST', {
        workspaceId,
        reason,
        hours,
        approverId,
      })
      setMessage(t('s6ak.grants.opened'))
      setApproverId('')
      await load(workspaceId)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('s6ak.grants.refused'))
    } finally {
      setBusy(false)
    }
  }

  async function recordRead(grantId: string) {
    setReadingGrantId(grantId)
    setError('')
    setMessage('')
    try {
      await apiSend('/api/operator/grants/reads', 'POST', { workspaceId, grantId })
      setMessage(t('s6ak.grants.readRecorded'))
      await load(workspaceId)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('s6ak.grants.refused'))
    } finally {
      setReadingGrantId('')
    }
  }

  // A read that failed is retried, not reloaded in half: the workspace list is re-read through the
  // key and the areas through `load`, because a button that only ran one of them would do nothing
  // whenever the other was the read that failed.
  const retry = useCallback(() => {
    void loadWorkspaces()
    load(workspaceId).catch(() => setError(t('s6ak.areas.loadError')))
  }, [load, loadWorkspaces, t, workspaceId])

  if (!payload) {
    return (
      <section className="flex w-full flex-col gap-2">
        <h2 className="text-lg font-semibold">{t('s6ak.areas.title')}</h2>
        {error ? (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert" className="text-sm text-danger-text">
              {error}
            </p>
            <button
              type="button"
              className="min-h-11 rounded border border-current/30 px-3 py-2 text-sm"
              onClick={retry}
            >
              {t('s6ak.areas.retry')}
            </button>
          </div>
        ) : null}
      </section>
    )
  }
  const { areas } = payload
  const canOpen =
    reason.length > 0 && approverId.trim().length > 0 && hours >= 1 && hours <= maxHours

  return (
    <section className="flex w-full flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{t('s6ak.areas.title')}</h2>
        <p className="text-sm opacity-80">{t('s6ak.areas.intro')}</p>
        <p className="text-sm opacity-80">{t('s6ak.areas.noSecrets')}</p>
      </header>

      <label className="flex flex-col gap-1 text-sm">
        <span>{t('s6f.operator.workspace')}</span>
        <select
          className="min-h-11 rounded border border-current/20 bg-transparent p-2"
          value={workspaceId}
          onChange={(event) => setWorkspaceId(event.target.value)}
        >
          <option value="">{t('s6f.operator.chooseWorkspace')}</option>
          {workspaces.map((workspace) => (
            <option key={workspace.id} value={workspace.id}>
              {workspace.name}
            </option>
          ))}
        </select>
      </label>

      <section className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">{t('s6ak.backups.title')}</h3>
        <Line label={t('s6ak.backups.schedule')}>{areas.backups.scheduleText}</Line>
        <Line label={t('s6ak.backups.lastSuccess')}>
          {areas.backups.screen.lastSuccess
            ? areas.backups.screen.lastSuccess.at
            : t('s6ak.backups.none')}
        </Line>
        <Line label={t('s6ak.backups.drill')}>{areas.backups.drill.note}</Line>
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">{t('s6ak.duplicate.title')}</h3>
        <Line label={t('s6ak.duplicate.carried')}>
          {areas.duplicateWorkspace.alwaysCarried.join(', ')}
        </Line>
        <Line label={t('s6ak.duplicate.neverCarried')}>
          {areas.duplicateWorkspace.neverCarried.join(', ')}
        </Line>
        <p className="text-sm opacity-80">{areas.duplicateWorkspace.boundaries.note}</p>
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">{t('s6ak.offboarding.title')}</h3>
        <ol className="list-decimal ps-5 text-sm">
          {areas.offboarding.steps.map((step) => (
            <li key={step}>
              <code>{step}</code> — {areas.offboarding.purposes[step]}
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">{t('s6ak.runbooks.title')}</h3>
        <Line label={t('s6ak.runbooks.coverage')}>
          {t('s6ak.runbooks.coverageValue', {
            runbooks: areas.runbooks.runbooks,
            jobs: areas.runbooks.jobs,
          })}
        </Line>
        {areas.runbooks.check.ok ? (
          <p className="text-sm">{t('s6ak.runbooks.ok')}</p>
        ) : (
          <ul className="list-disc ps-5 text-sm text-danger-text">
            {(areas.runbooks.check.missing ?? []).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">{t('s6ak.signin.title')}</h3>
        <p className="text-sm">{areas.signinHistory.notes.retention}</p>
        <p className="text-sm">{areas.signinHistory.notes.start}</p>
        <p className="text-sm opacity-80">{areas.signinHistory.notes.gaps}</p>
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">{t('s6ak.retention.title')}</h3>
        <Line label={t('s6ak.retention.kinds')}>{areas.retention.kinds.join(', ')}</Line>
        <Line label={t('s6ak.retention.state')}>
          {areas.retention.normalized.ok
            ? t('s6ak.retention.configured')
            : t('s6ak.retention.incomplete')}
        </Line>
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">{t('s6ak.secrets.title')}</h3>
        <p className="text-sm opacity-80">{t('s6ak.secrets.noValues')}</p>
        <Line label={t('s6ak.secrets.missingRows')}>
          {areas.secrets.coverage.kindsWithoutARow.length === 0 &&
          areas.secrets.coverage.rowsMissingAFact.length === 0
            ? t('s6ak.secrets.coverageOk')
            : [
                ...areas.secrets.coverage.kindsWithoutARow,
                ...areas.secrets.coverage.rowsMissingAFact,
              ].join(', ')}
        </Line>
        <Line label={t('s6ak.secrets.rotation')}>{areas.secrets.rotationSteps.join(' → ')}</Line>
        <Line label={t('s6ak.secrets.rehearsal')}>
          {areas.secrets.rehearsal.due
            ? t('s6ak.secrets.rehearsalDue', { months: areas.secrets.rehearsal.everyMonths })
            : t('s6ak.secrets.rehearsalNotDue')}
        </Line>
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">{t('s6ak.support.title')}</h3>
        <Line label={t('s6ak.support.keyTables')}>
          {areas.support.keyAccess.keyTables.length === 0
            ? t('s6ak.support.noKeys')
            : areas.support.keyAccess.keyTables.join(', ')}
        </Line>
        <Line label={t('s6ak.support.refusals')}>{areas.support.refusals.length}</Line>
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">{t('s6ak.incidents.title')}</h3>
        <ul className="list-disc ps-5 text-sm">
          {areas.incidents.classification.map((row) => (
            <li key={row.kind}>
              <code>{row.kind}</code> —{' '}
              {row.incident ? t('s6ak.incidents.isIncident') : t('s6ak.incidents.workspaceEvent')}
              {row.personNotice ? `, ${t('s6ak.incidents.notice')}` : ''}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-base font-semibold">{t('s6ak.grants.title')}</h3>
        <p className="text-sm opacity-80">{t('s6ak.grants.intro')}</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span>{t('s6ak.grants.reason')}</span>
            <select
              className="min-h-11 rounded border border-current/20 bg-transparent p-2"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            >
              <option value="">{t('s6ak.grants.chooseReason')}</option>
              {reasons.map((candidate) => (
                <option key={candidate} value={candidate}>
                  {candidate}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span>{t('s6ak.grants.hours', { max: maxHours })}</span>
            <input
              type="number"
              min={1}
              max={maxHours}
              className="min-h-11 w-24 rounded border border-current/20 bg-transparent p-2"
              value={hours}
              onChange={(event) => setHours(Number(event.target.value))}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span>{t('s6ak.grants.approver')}</span>
            <input
              className="min-h-11 rounded border border-current/20 bg-transparent p-2"
              value={approverId}
              placeholder={t('s6ak.grants.approverHint')}
              onChange={(event) => setApproverId(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="min-h-11 rounded border border-current/30 px-3 py-2 text-sm disabled:opacity-50"
            disabled={!canOpen || busy}
            onClick={openBreakGlass}
          >
            {busy ? t('s6ak.grants.opening') : t('s6ak.grants.open')}
          </button>
        </div>
        {message ? <p className="text-sm">{message}</p> : null}
        {error ? (
          <p role="alert" className="text-sm text-danger-text">
            {error}
          </p>
        ) : null}
        {grants.length === 0 ? (
          <p className="text-sm opacity-70">{t('s6ak.grants.empty')}</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {grants.map((grant) => (
              <li key={grant.id} className="rounded border border-current/20 p-2">
                <p className="font-medium">
                  <code>{grant.reason}</code>{' '}
                  {grant.summary.used ? t('s6ak.grants.used') : t('s6ak.grants.unused')}
                </p>
                <p className="text-xs opacity-60">
                  {grant.operatorId} · {t('s6ak.grants.approvedBy')} {grant.approverId} ·{' '}
                  {t('s6ak.grants.expires', { at: grant.expiresAt })}
                </p>
                <button
                  type="button"
                  className="mt-1 min-h-11 rounded border border-current/30 px-3 py-2 text-sm disabled:opacity-50"
                  disabled={readingGrantId === grant.id}
                  onClick={() => recordRead(grant.id)}
                >
                  {readingGrantId === grant.id
                    ? t('s6ak.grants.readRecording')
                    : t('s6ak.grants.recordRead')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}
