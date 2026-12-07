'use client'

/**
 * The operator console (spec 15.13 SUP-003 to SUP-005, spec 27.18 ENC-178).
 *
 * The screen renders the support action catalogue and nothing else: the rows come from
 * `/api/operator/actions`, which reads `core/admin/support-actions`, so this file names no action of
 * its own. Running one sends the name, a reason and the scalars the operator typed; the server
 * refuses a name that is not on the catalogue and a parameter that looks like a secret, and returns
 * the record it stored.
 *
 * What the screen never shows: a secret value, a key, a ciphertext or any user content. There is no
 * field for one and no route that would return one - a support action does not touch content, and the
 * log holds the five facts and the scalars.
 */
import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'

interface ConsoleRow {
  name: string
  effect: string
  undo: 'available' | 'none'
  secondConfirmation: boolean
  enabled: boolean
  why: string
}

interface Counts {
  total: number
  refused: number
}

interface ActionList {
  rows: ConsoleRow[]
  contentActions: string[]
  canBulk: boolean
  counts: Counts
}

interface RunResponse {
  run: {
    allowed: boolean
    refusal: string | null
    undoWindow: 'open' | 'none'
    refusedParams: string[]
  }
  record: { id: string; at: number }
  counts: Counts
}

interface AuditRow {
  id: string
  actor: string
  target: string
  action: string
  reason: string
  allowed: boolean
  at: number
}

interface WorkspaceRow {
  id: string
  name: string
}

export function OperatorConsole() {
  const { t } = useAppTranslator()
  const [workspaces, setWorkspaces] = useState<WorkspaceRow[]>([])
  const [workspaceId, setWorkspaceId] = useState('')
  const [list, setList] = useState<ActionList | null>(null)
  const [audit, setAudit] = useState<AuditRow[]>([])
  const [selected, setSelected] = useState('')
  const [reason, setReason] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<RunResponse | null>(null)
  // A failed read is held as its catalog key, not as the sentence it produced. The two effects that
  // read the workspace run once per workspace; translating inside them would put the translator in
  // their dependency list, and it changes whenever a catalog lands, so the console would refetch
  // itself for a message nobody is reading. The key is resolved at render instead, which also makes
  // the message follow the language it is read in rather than the one it failed in.
  const [error, setError] = useState<{ key: string } | { text: string } | null>(null)
  const errorText = error === null ? null : 'key' in error ? t(error.key) : error.text

  useEffect(() => {
    let live = true
    apiGet<{ workspaces: WorkspaceRow[] }>('/api/workspaces')
      .then((body) => {
        if (!live) return
        setWorkspaces(body.workspaces ?? [])
        setWorkspaceId((current) => current || body.workspaces?.[0]?.id || '')
      })
      .catch(() => setError({ key: 'm1.operator.workspaceListUnreadable' }))
    return () => {
      live = false
    }
  }, [])

  const load = useCallback(async (id: string) => {
    if (!id) return
    const [actions, log] = await Promise.all([
      apiGet<ActionList>('/api/operator/actions', { workspaceId: id }),
      apiGet<{ rows: AuditRow[] }>('/api/operator/audit', { workspaceId: id, limit: 20 }),
    ])
    setList(actions)
    setAudit(log.rows ?? [])
  }, [])

  useEffect(() => {
    load(workspaceId).catch(() => setError({ key: 'm1.operator.workspaceUnreadable' }))
  }, [workspaceId, load])

  const row = list?.rows.find((candidate) => candidate.name === selected)
  const canRun =
    Boolean(row?.enabled) && reason.trim().length > 0 && (!row?.secondConfirmation || confirmed)

  async function run() {
    if (!row) return
    setBusy(true)
    setError(null)
    try {
      const body = await apiSend<RunResponse>('/api/operator/actions', 'POST', {
        workspaceId,
        action: row.name,
        reason,
        confirmPermanent: confirmed || undefined,
      })
      setOutcome(body)
      setReason('')
      setConfirmed(false)
      await load(workspaceId)
    } catch (err) {
      setError({ text: err instanceof Error ? err.message : 'The action could not be run.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="flex w-full flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold">{t('s6f.operator.title')}</h1>
        <p className="text-sm opacity-80">{t('s6f.operator.intro')}</p>
        <p className="text-sm opacity-80">{t('s6f.operator.noSecrets')}</p>
      </header>

      <label className="flex flex-col gap-1 text-sm">
        <span>{t('s6f.operator.workspace')}</span>
        <select
          className="rounded border border-current/20 bg-transparent p-2"
          value={workspaceId}
          onChange={(event) => {
            // A reason, a ticked confirmation and an outcome belong to the workspace they were
            // given in. Carrying them across would arm a permanent action with a confirmation the
            // operator gave for a different workspace, so the switch clears them along with the
            // catalogue on screen, which is still the previous workspace's until the load returns.
            setSelected('')
            setReason('')
            setConfirmed(false)
            setOutcome(null)
            setError(null)
            setList(null)
            setWorkspaceId(event.target.value)
          }}
        >
          <option value="">{t('s6f.operator.chooseWorkspace')}</option>
          {workspaces.map((workspace) => (
            <option key={workspace.id} value={workspace.id}>
              {workspace.name}
            </option>
          ))}
        </select>
      </label>

      {list ? (
        <>
          <p className="text-sm opacity-70">
            {t('s6f.operator.counts', {
              total: list.counts.total,
              refused: list.counts.refused,
            })}
          </p>
          <p className="text-sm opacity-70">{t('s6f.operator.contentNone')}</p>

          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-start">
                <th className="border-b border-current/20 p-2 text-start">
                  {t('s6f.operator.action')}
                </th>
                <th className="border-b border-current/20 p-2 text-start">
                  {t('s6f.operator.effect')}
                </th>
                <th className="border-b border-current/20 p-2 text-start">
                  {t('s6f.operator.undoAvailable')}
                </th>
              </tr>
            </thead>
            <tbody>
              {list.rows.map((candidate) => (
                <tr
                  key={candidate.name}
                  className={candidate.name === selected ? 'bg-current/5' : undefined}
                >
                  <td className="border-b border-current/10 p-2">
                    <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
                      <input
                        type="radio"
                        name="operator-action"
                        value={candidate.name}
                        checked={candidate.name === selected}
                        disabled={!candidate.enabled}
                        onChange={() => {
                          setSelected(candidate.name)
                          setConfirmed(false)
                          setOutcome(null)
                        }}
                      />
                      <code>{candidate.name}</code>
                    </label>
                    {candidate.enabled ? null : (
                      <p className="mt-1 text-xs opacity-70">
                        {t('s6f.operator.disabled', { why: candidate.why })}
                      </p>
                    )}
                  </td>
                  <td className="border-b border-current/10 p-2">{candidate.effect}</td>
                  <td className="border-b border-current/10 p-2">
                    {candidate.undo === 'available'
                      ? t('s6f.operator.undoAvailable')
                      : t('s6f.operator.undoNone')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex flex-col gap-2">
            <label className="flex flex-col gap-1 text-sm">
              <span>{t('s6f.operator.reason')}</span>
              <input
                className="rounded border border-current/20 bg-transparent p-2"
                value={reason}
                placeholder={t('s6f.operator.reasonHint')}
                onChange={(event) => setReason(event.target.value)}
              />
            </label>
            {row?.secondConfirmation ? (
              <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                />
                <span>{t('s6f.operator.confirm')}</span>
              </label>
            ) : null}
            <button
              type="button"
              className="w-fit rounded border border-current/30 px-3 py-2 text-sm disabled:opacity-50"
              disabled={!canRun || busy}
              onClick={run}
            >
              {busy ? t('s6f.operator.running') : t('s6f.operator.run')}
            </button>
          </div>

          {outcome ? (
            <div className="rounded border border-current/20 p-3 text-sm">
              {outcome.run.allowed ? (
                <p>
                  {t('s6f.operator.done', {
                    at: new Date(outcome.record.at).toISOString(),
                  })}
                </p>
              ) : (
                <p>{t('s6f.operator.refused', { why: outcome.run.refusal ?? '' })}</p>
              )}
              {outcome.run.refusedParams.length > 0 ? (
                <p className="opacity-80">
                  {t('s6f.operator.refusedParams', { names: outcome.run.refusedParams.join(', ') })}
                </p>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}

      {errorText ? (
        <p role="alert" className="text-sm text-danger-text">
          {errorText}
        </p>
      ) : null}

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold">{t('s6f.operator.audit.title')}</h2>
        {audit.length === 0 ? (
          <p className="text-sm opacity-70">{t('s6f.operator.audit.empty')}</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {audit.map((entry) => (
              <li key={entry.id} className="rounded border border-current/20 p-2">
                <p className="font-medium">
                  <code>{entry.action}</code>{' '}
                  {entry.allowed
                    ? t('s6f.operator.audit.allowed')
                    : t('s6f.operator.audit.refused')}
                </p>
                <p className="opacity-80">{entry.reason}</p>
                <p className="text-xs opacity-60">
                  {entry.actor} · {new Date(entry.at).toISOString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}
