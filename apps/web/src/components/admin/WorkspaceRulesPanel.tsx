'use client'

/**
 * Workspace rules, on `/settings/admin` (WS-1): whether the workspace accepts new work, what a
 * workspace being deleted answers in public, who was last active (coarsely), and the terms record.
 *
 * Everything shown comes from one read, `GET /api/admin/workspace-rules`, which runs the rule
 * modules in `core/workspace`. This screen states them; it does not decide any of them. Layout
 * uses logical properties only, so it mirrors in Arabic.
 */
import { useCallback, useEffect, useState } from 'react'
import type { WorkspaceRules } from '@learning-hub/core/workspace'
import { Button, Callout, Panel, Skeleton, TextArea } from '@/ui'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'

type T = (key: string, params?: Record<string, string | number>) => string

/** The four things that keep working while suspended, keyed by the words core states them in. */
const STILL_WORKS_KEYS: Record<string, string> = {
  'reading and searching': 's6e.rules.works.read',
  'exporting your own data': 's6e.rules.works.export',
  'downloading invoices': 's6e.rules.works.invoices',
  'deleting your own content': 's6e.rules.works.delete',
}

/** The coarse marker in the reader's language: today, yesterday, days, weeks or months. */
export function activityWords(
  marker: { step: 'day' | 'week' | 'month'; daysAgo: number },
  t: T,
): string {
  if (marker.step === 'day') {
    if (marker.daysAgo === 0) return t('s6e.rules.activity.today')
    if (marker.daysAgo === 1) return t('s6e.rules.activity.yesterday')
    return t('s6e.rules.activity.days', { count: marker.daysAgo })
  }
  if (marker.step === 'week')
    return t('s6e.rules.activity.weeks', { count: Math.floor(marker.daysAgo / 7) })
  return t('s6e.rules.activity.months', { count: Math.floor(marker.daysAgo / 30) })
}

export function WorkspaceRulesPanel({ workspaceId, t }: { workspaceId: string; t: T }) {
  const [rules, setRules] = useState<WorkspaceRules | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [terms, setTerms] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    try {
      setRules(await apiGet<WorkspaceRules>('/api/admin/workspace-rules', { workspaceId, tz }))
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      setLoaded(true)
    }
  }, [workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const act = useCallback(
    async (body: Record<string, unknown>) => {
      setBusy(true)
      setRefusal(null)
      try {
        await apiSend('/api/admin/workspace-rules', 'POST', { workspaceId, ...body })
        await load()
      } catch (error) {
        setRefusal(
          error instanceof HubApiError && error.code === 'wrong_workspace'
            ? t('s6e.rules.wrongWorkspace')
            : t('s6e.rules.refused'),
        )
      } finally {
        setBusy(false)
      }
    },
    [load, t, workspaceId],
  )

  if (!loaded) return <Skeleton className="h-32 w-full" />
  if (failed || !rules)
    return (
      <div className="space-y-2">
        {/* A failed read is not a refusal: this says what did not load, not who may see it. */}
        <Callout tone="warning">{t('security.readFailed')}</Callout>
        <Button variant="secondary" onClick={() => void load()}>
          {t('security.readFailed.retry')}
        </Button>
      </div>
    )

  const { state, deletion, members, terms: termsView } = rules
  const suspended = state.banner.state !== 'active'

  return (
    <div className="space-y-4" data-testid="workspace-rules">
      <Panel title={t('s6e.rules.state.title')}>
        {suspended ? (
          <Callout tone="warning">
            {t(`s6e.rules.state.${state.banner.state}`)}
            <ul className="mt-2 list-disc ps-5 text-sm">
              {state.banner.stillWorks.map((works) => (
                <li key={works}>{t(STILL_WORKS_KEYS[works] ?? works)}</li>
              ))}
            </ul>
          </Callout>
        ) : (
          <p className="text-sm">{t('s6e.rules.state.active')}</p>
        )}
        {state.retentionPaused ? (
          <p className="text-sm text-tertiary">{t('s6e.rules.retentionPaused')}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {!suspended ? (
            <Button disabled={busy} onClick={() => void act({ action: 'suspend' })}>
              {t('s6e.rules.suspend')}
            </Button>
          ) : (
            <Button disabled={busy} onClick={() => void act({ action: 'lift' })}>
              {t('s6e.rules.lift')}
            </Button>
          )}
        </div>
        <p className="text-xs text-tertiary">{t('s6e.rules.suspend.hint')}</p>
        {refusal ? <Callout tone="danger">{refusal}</Callout> : null}
      </Panel>

      <Panel title={t('s6e.rules.deletion.title')}>
        {deletion.scheduled ? (
          <>
            <Callout tone="warning">{t('s6e.rules.deletion.scheduled')}</Callout>
            <ul className="space-y-1 text-sm">
              {deletion.publicSurfaces.map((s) => (
                <li key={s.surface}>
                  {t(`s6e.rules.surface.${s.surface}`)}: {t('s6e.rules.surface.notFound')}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm">{t('s6e.rules.deletion.none')}</p>
        )}
      </Panel>

      <Panel title={t('s6e.rules.members.title')}>
        <p className="text-sm text-tertiary">{t('s6e.rules.members.definition')}</p>
        <table className="w-full text-sm">
          <tbody>
            {members.rows.map((row, index) => (
              <tr key={String(row.fields.id ?? index)}>
                <td dir="auto">{String(row.fields.displayName ?? '')}</td>
                <td>{String(row.fields.role ?? '')}</td>
                <td className="text-end">
                  {row.activity ? activityWords(row.activity, t) : t('s6e.rules.activity.hidden')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-tertiary">
          {t('s6e.rules.members.boundary', { count: members.minAggregateSize })}
        </p>
      </Panel>

      <Panel title={t('s6e.rules.terms.title')}>
        {termsView.current ? (
          <p className="text-sm">
            {t('s6e.rules.terms.accepted', {
              version: termsView.current.version,
              accepted: termsView.acceptedCurrent,
              total: termsView.activeMembers,
            })}
          </p>
        ) : (
          <p className="text-sm">{t('s6e.rules.terms.none')}</p>
        )}
        <TextArea
          label={t('s6e.rules.terms.label')}
          hint={t('s6e.rules.terms.hint')}
          value={terms}
          maxLength={20_000}
          onChange={(event) => setTerms(event.target.value)}
        />
        <Button
          disabled={busy || terms.trim() === ''}
          onClick={() => void act({ action: 'set-terms', text: terms }).then(() => setTerms(''))}
        >
          {t('s6e.rules.terms.save')}
        </Button>
        <p className="text-xs text-tertiary">{t('s6e.rules.terms.limits')}</p>
      </Panel>
    </div>
  )
}
