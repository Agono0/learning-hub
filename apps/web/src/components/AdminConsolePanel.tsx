'use client'

/**
 * Settings > Admin console (spec 15.09 RPT-001 with 11.18 DRS-001, 15.09 DPA-001/DPA-002,
 * 15.35 CSV-001/CSV-002, and 15.4 ADX-005): the workspace's health, its residency, the
 * agreement it accepted, a member import, and the five security policies on the same screen.
 *
 * Every number comes from the route that owns it, so the console cannot disagree with the
 * detail screen it links. A source that could not be read is shown as unavailable rather than
 * green, and an import is checked as a dry run before a single invitation is sent. Layout uses
 * logical properties only, so it mirrors in Arabic.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ImportRowResult } from '@learning-hub/core/admin/member-import'
import { Button, Callout, Panel, SelectField, Skeleton, TextArea } from '@/ui'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { apiGet, apiSend } from '@/lib/transport'
import { useConsoleWorkspace } from '@/lib/console-workspace'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { SecurityPolicyPanel } from './SecurityPolicyPanel'
import { RestorePointsPanel } from './admin/RestorePointsPanel'
import { StoragePanel } from './admin/StoragePanel'
import { ManagedPolicyPanel } from './admin/ManagedPolicyPanel'
import { WorkspaceRulesPanel } from './admin/WorkspaceRulesPanel'
import { LimitWarningsPanel } from './admin/LimitWarningsPanel'
import { InviteMailPanel } from './admin/InviteMailPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { importFailureKey } from '@/lib/failure-reason-keys'
import '@/ui/lane-catalogs/subsets/src-components--l15b-admin-console'
import '@/ui/lane-catalogs/subsets/src-components--l15c-c8-workspace-admin'
import { writeFailureText } from '@/lib/write-failure'

function Pending({ dir }: { dir: 'ltr' | 'rtl' }) {
  return (
    <div className="space-y-3" dir={dir}>
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-24 w-full" />
    </div>
  )
}

interface HealthRow {
  key: string
  title: string
  state: 'healthy' | 'attention' | 'unavailable'
  line: string
  link: string
}

interface HealthPayload {
  rows: HealthRow[]
  computedAt: string
  emptyState: string
  statement: string
  unreadSources: string[]
  plan: { plan: string; source: string; warnings: string[] } | null
  details: {
    plan: { plan: string; source: string; warnings: number } | null
    meters: { limitKey: string; value: number; limit: number }[] | null
    members: { seats: number; invited: number } | null
  }
}

const STATE_TONE: Record<HealthRow['state'], string> = {
  healthy: 'text-emerald-700 dark:text-emerald-300',
  attention: 'text-amber-700 dark:text-amber-300',
  unavailable: 'text-tertiary',
}

/** RPT-001 rules 1 to 9: one row per source, computed on read, linked to its detail screen. */
export function AdminHealthPanel({ locale }: { locale?: string }) {
  const translator = useAppTranslator(locale)
  const { t, dir } = translator
  const { query: workspace, workspaceId } = useConsoleWorkspace()
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const health = useQuery<HealthPayload>({
    queryKey: ['admin-console', 'health', workspaceId, tz],
    enabled: workspaceId !== null,
    queryFn: () =>
      apiGet<HealthPayload>(
        `/api/admin/health?workspaceId=${encodeURIComponent(workspaceId!)}&tz=${encodeURIComponent(tz)}`,
      ),
  })

  // A 200 is not a payload: `rows`, `computedAt` and `details` are what this panel prints, so a body
  // without them (a proxy, a partial deploy, a handler answering `{}`) is the unreadable state
  // below, not a throw on the first destructured field.
  const shapeOk =
    health.data === undefined ||
    (Array.isArray(health.data?.rows) &&
      typeof health.data?.computedAt === 'string' &&
      Boolean(health.data?.details))

  if (workspace.isPending || health.isPending) return <Pending dir={dir} />
  if (workspace.isError || health.isError || !health.data || !shapeOk)
    return (
      <div dir={dir} className="space-y-2">
        {/* A failed read is not a refusal: a 500 or a timeout is not the summary saying this person
            may not see it. State what could not be read and offer the read again. */}
        <Callout tone="warning">{t('admin.health.unreadable')}</Callout>
        <Button
          variant="secondary"
          onClick={() => {
            void workspace.refetch()
            void health.refetch()
          }}
        >
          {t('admin.health.retry')}
        </Button>
      </div>
    )

  const { rows, computedAt, unreadSources, details } = health.data
  // Spec 13.11: digits in UI chrome stay Latin, so the moment is pinned to them and cannot
  // disagree with the counts on the same screen.
  const moment = formatMoment(computedAt, translator.locale, 'date-time', { numerals: 'latn' })
  const planSource = details.plan
    ? t(`admin.health.source.${details.plan.source}`)
    : t('admin.health.source.unknown')
  const overLimit = details.meters ?? []
  return (
    <Panel>
      <div className="space-y-4" dir={dir}>
        <h2 className="text-lg font-semibold text-start">{t('admin.health.title')}</h2>
        <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {rows.map((row) => (
            <li
              key={row.key}
              className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:gap-4"
            >
              <span className="w-full text-sm font-medium text-start sm:w-48">
                {t(`admin.health.row.${row.key}`)}
              </span>
              <span className={`flex-1 text-sm text-start ${STATE_TONE[row.state]}`}>
                {t(`admin.health.state.${row.state}`)}
              </span>
            </li>
          ))}
        </ul>
        <div className="space-y-2 text-sm">
          <p className="text-start">
            {t('admin.health.plan.line', {
              plan: t(`admin.plan.${details.plan?.plan ?? 'free'}`),
              source: planSource,
            })}
            {details.plan && details.plan.warnings > 0
              ? ` ${t('admin.health.plan.warnings', { count: details.plan.warnings })}`
              : ''}
          </p>
          <p className="text-start">
            {overLimit.length === 0
              ? t('admin.health.meters.none')
              : t('admin.health.meters.some', { count: overLimit.length })}
          </p>
          {overLimit.length > 0 ? (
            <ul className="list-disc space-y-1 ps-5">
              {overLimit.map((meter) => (
                <li key={meter.limitKey}>
                  {t(`admin.meter.${meter.limitKey}`)}:{' '}
                  <bdi dir="ltr">
                    <bdi dir="ltr">
                      {meter.value} / {meter.limit}
                    </bdi>
                  </bdi>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-start">
            {details.members
              ? `${t('admin.health.members.seats', { count: details.members.seats })}, ${t(
                  'admin.health.members.invited',
                  { count: details.members.invited },
                )}`
              : t('admin.health.unavailable.line')}
          </p>
        </div>
        {moment ? (
          <p className="text-xs text-tertiary text-start">
            {t('admin.health.computedAt')} {moment}
          </p>
        ) : null}
        {unreadSources.length > 0 ? (
          <Callout tone="warning">
            {t('admin.health.unread')}{' '}
            {unreadSources
              .map((key) => t(`admin.health.row.${key}`))
              .join(dir === 'rtl' ? '، ' : ', ')}
          </Callout>
        ) : null}
      </div>
    </Panel>
  )
}

interface RegionPayload {
  region: string
  labelKey: string
  assigned: boolean
  regions: { code: string; labelKey: string; status: string }[]
  movePath: boolean
}

/** DRS-001: where the workspace's content lives, and the two facts a reader needs with it. */
export function AdminResidencyPanel({ locale }: { locale?: string }) {
  const { t, dir } = useAppTranslator(locale)
  const { query: workspace, workspaceId } = useConsoleWorkspace()
  const region = useQuery<RegionPayload>({
    queryKey: ['admin-console', 'region', workspaceId],
    enabled: workspaceId !== null,
    queryFn: () =>
      apiGet<RegionPayload>(
        `/api/workspace/region?workspaceId=${encodeURIComponent(workspaceId!)}`,
      ),
  })

  if (workspace.isPending || region.isPending) return <Pending dir={dir} />
  if (workspace.isError || region.isError || !region.data)
    return (
      <div dir={dir}>
        <Callout tone="warning">{t('admin.residency.refused')}</Callout>
      </div>
    )

  const data = region.data
  return (
    <Panel>
      <div className="space-y-3" dir={dir}>
        <h2 className="text-lg font-semibold text-start">{t('admin.residency.title')}</h2>
        <p className="text-sm text-start">
          {t('admin.residency.current')} <strong>{data.region}</strong>
          {data.assigned ? ` — ${t('admin.residency.assigned')}` : ''}
        </p>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {data.regions.map((r) => (
            <li key={r.code}>
              <span dir="ltr">{r.code}</span> — {t(`admin.residency.state.${r.status}`)}
            </li>
          ))}
        </ul>
        {/* One sentence, because two said opposite things: "the region is fixed" followed by
            "a move path exists" left the reader to guess which was true. */}
        <p className="text-sm text-neutral-600 text-start dark:text-neutral-300">
          {data.movePath ? t('admin.residency.changeable') : t('admin.residency.fixed')}
        </p>
      </div>
    </Panel>
  )
}

interface AgreementPayload {
  row: {
    accepted: boolean
    version: number | null
    line: string
    versionLink: string | null
    history: { version: number; date: string; isCurrent: boolean }[]
  }
  latest: number
  versions: { version: number; date: string }[]
}

/** DPA-001 and DPA-002: the accepted version, its history, and the signed copy. */
export function AdminAgreementsPanel({ locale }: { locale?: string }) {
  const { t, dir } = useAppTranslator(locale)
  const client = useQueryClient()
  const { query: workspace, workspaceId } = useConsoleWorkspace()
  const [refusal, setRefusal] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  const agreements = useQuery<AgreementPayload>({
    queryKey: ['admin-console', 'agreements', workspaceId],
    enabled: workspaceId !== null,
    queryFn: () =>
      apiGet<AgreementPayload>(
        `/api/admin/agreements?workspaceId=${encodeURIComponent(workspaceId!)}`,
      ),
  })

  const accept = useMutation({
    mutationFn: (version: number) =>
      apiSend<unknown>('/api/admin/agreements', 'POST', { workspaceId, version }),
    onSuccess: () => {
      setRefusal(null)
      setConfirming(false)
      void client.invalidateQueries({ queryKey: ['admin-console', 'agreements'] })
    },
    onError: (error: unknown) => {
      setRefusal(writeFailureText(error, 'failure.what.change'))
    },
  })

  if (workspace.isPending || agreements.isPending) return <Pending dir={dir} />
  if (workspace.isError || agreements.isError || !agreements.data)
    return (
      <div dir={dir}>
        <Callout tone="warning">{t('admin.agreements.refused')}</Callout>
      </div>
    )

  const { row, latest } = agreements.data
  return (
    <Panel>
      <div className="space-y-3" dir={dir}>
        <h2 className="text-lg font-semibold text-start">{t('admin.agreements.title')}</h2>
        <p className="text-sm text-start">{row.line}</p>
        {row.versionLink ? (
          <a className="text-sm underline underline-offset-2 text-start" href={row.versionLink}>
            {t('admin.agreements.signedCopy')}
          </a>
        ) : null}
        <div className="space-y-1">
          <p className="text-sm font-medium text-start">{t('admin.agreements.history')}</p>
          <ul className="list-disc space-y-1 ps-5 text-sm">
            {(Array.isArray(row.history) ? row.history : []).map((v) => (
              <li key={v.version}>
                {v.version} — {v.date}
                {v.isCurrent ? ` (${t('admin.agreements.current')})` : ''}
              </li>
            ))}
          </ul>
        </div>
        {row.accepted ? null : confirming ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => accept.mutate(latest)} disabled={accept.isPending}>
              {t('admin.agreements.confirm')} {latest}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              {t('admin.agreements.cancel')}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-start">{t('admin.agreements.once')}</p>
            <Button onClick={() => setConfirming(true)}>
              {t('admin.agreements.accept')} {latest}
            </Button>
          </div>
        )}
        {refusal ? <Callout tone="warning">{refusal}</Callout> : null}
      </div>
    </Panel>
  )
}

interface DryRunPayload {
  rows: ImportRowResult[]
  counts: Record<string, number>
  wouldInvite: number
  seatsRemaining: number | null
  seatNote: string
  createsNothing: true
  example: string
  defaultRole: string
}

interface CommitPayload {
  sent: { address: string; invitationId: string; link: string | null }[]
  failed: { address: string; reason: string }[]
  skipped: number
  counts: Record<string, number>
  seatNote: string
}

/** CSV-001 and CSV-002: check the file, read every row's verdict, then send. */
export function AdminMemberImportPanel({ locale }: { locale?: string }) {
  const { t, dir } = useAppTranslator(locale)
  const { query: workspace, workspaceId } = useConsoleWorkspace()
  const [csv, setCsv] = useState('')
  const [refusal, setRefusal] = useState<string | null>(null)
  const [dryRun, setDryRun] = useState<DryRunPayload | null>(null)
  const [committed, setCommitted] = useState<CommitPayload | null>(null)

  const check = useMutation({
    mutationFn: () =>
      apiSend<DryRunPayload>('/api/admin/members/import', 'POST', { workspaceId, csv }),
    onSuccess: (result) => {
      setRefusal(null)
      setCommitted(null)
      setDryRun(result)
    },
    onError: (error: unknown) => {
      setDryRun(null)
      setRefusal(writeFailureText(error, 'failure.what.change'))
    },
  })

  const commit = useMutation({
    mutationFn: () =>
      apiSend<CommitPayload>('/api/admin/members/import/commit', 'POST', { workspaceId, csv }),
    onSuccess: (result) => {
      setRefusal(null)
      setCommitted(result)
      setDryRun(null)
    },
    onError: (error: unknown) => {
      setRefusal(writeFailureText(error, 'failure.what.change'))
    },
  })

  if (workspace.isPending) return <Pending dir={dir} />

  return (
    <Panel>
      <div className="space-y-3" dir={dir}>
        <h2 className="text-lg font-semibold text-start">{t('admin.import.title')}</h2>
        <p className="text-sm text-neutral-600 text-start dark:text-neutral-300">
          {t('admin.import.body')}
        </p>
        <Callout tone="accent">{t('admin.import.noEmail')}</Callout>
        <p className="text-xs text-tertiary text-start">
          {t('admin.import.example')} <code>address,role</code>
        </p>
        <TextArea
          label={t('admin.import.address')}
          value={csv}
          onChange={(event) => setCsv(event.target.value)}
          rows={6}
          placeholder={'sam@example.com,member\nada@example.com,viewer'}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => check.mutate()}
            disabled={check.isPending || csv.trim() === '' || workspaceId === null}
          >
            {t('admin.import.check')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => commit.mutate()}
            disabled={
              commit.isPending || !dryRun || dryRun.wouldInvite === 0 || workspaceId === null
            }
          >
            {t('admin.import.create')}
          </Button>
          {/* A disabled button with no reason is a dead end: the reader cannot tell whether they
              need to check the file first, whether the addresses are wrong, or whether they lack a
              permission. The copy above says to check the file; this says it at the button. */}
          {(!dryRun || dryRun.wouldInvite === 0) && (
            <span className="text-xs text-neutral-700 dark:text-neutral-300">
              {t('admin.import.createNeedsCheck')}
            </span>
          )}
        </div>
        {dryRun ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-start">{t('admin.import.counts')}</p>
            <ul className="list-disc space-y-1 ps-5 text-sm">
              {Object.entries(dryRun.counts).map(([rowClass, count]) => (
                <li key={rowClass}>
                  {t(`admin.import.rowClass.${rowClass}`)}: {count}
                </li>
              ))}
            </ul>
            <p className="text-sm text-start">
              {dryRun.seatsRemaining === null
                ? t('admin.import.seats.none')
                : dryRun.wouldInvite <= dryRun.seatsRemaining
                  ? t('admin.import.seats.fit', { count: dryRun.wouldInvite })
                  : t('admin.import.seats.partial', {
                      fit: dryRun.seatsRemaining,
                      total: dryRun.wouldInvite,
                    })}
            </p>
            <p className="text-xs text-tertiary text-start">{t('admin.import.createsNothing')}</p>
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="px-2 py-1 text-start">{t('admin.import.line')}</th>
                  <th className="border-s border-neutral-200 px-2 py-1 text-start dark:border-neutral-800">
                    {t('admin.import.address')}
                  </th>
                  <th className="border-s border-neutral-200 px-2 py-1 text-start dark:border-neutral-800">
                    {t('admin.import.role')}
                  </th>
                  <th className="border-s border-neutral-200 px-2 py-1 text-start dark:border-neutral-800">
                    {t('admin.import.verdict')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {dryRun.rows.map((row) => (
                  <tr
                    key={row.line}
                    className="border-t border-neutral-200 dark:border-neutral-800"
                  >
                    <td className="px-2 py-1 text-start">{row.line}</td>
                    <td className="border-s border-neutral-200 px-2 py-1 text-start dark:border-neutral-800">
                      <bdi dir="ltr">{row.address}</bdi>
                    </td>
                    <td className="border-s border-neutral-200 px-2 py-1 text-start dark:border-neutral-800">
                      {row.role ?? ''}
                    </td>
                    <td className="border-s border-neutral-200 px-2 py-1 text-start dark:border-neutral-800">
                      {t(`admin.import.rowClass.${row.rowClass}`)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {committed ? (
          <div className="space-y-1">
            <p className="text-sm font-medium text-start">{t('admin.import.sent')}</p>
            <p className="text-sm text-start">
              {t('admin.import.sentCount', { count: committed.sent.length })},{' '}
              {t('admin.import.failedCount', { count: committed.failed.length })},{' '}
              {t('admin.import.skippedCount', { count: committed.skipped })}
            </p>
            {committed.sent.length > 0 ? (
              <ul className="space-y-1 text-sm">
                {committed.sent.map((row) => (
                  <li key={row.invitationId}>
                    <span className="text-start">
                      {t('admin.import.copyHint')}{' '}
                      {/* Isolation, so the address and anything after it keep their own direction. */}
                      <bdi dir="ltr">{row.address}</bdi>
                    </span>
                    {row.link ? (
                      <code className="mt-1 block break-all text-xs" dir="ltr">
                        {row.link}
                      </code>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {committed.failed.length > 0 ? (
              <ul className="list-disc space-y-1 ps-5 text-sm">
                {committed.failed.map((row) => (
                  <li key={row.address}>
                    {row.address} — {t(importFailureKey(row.reason))}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        {refusal ? <Callout tone="warning">{refusal}</Callout> : null}
      </div>
    </Panel>
  )
}

interface SessionSummaryRow {
  memberId: string
  displayName: string
  role: string
  activeCount: number
  lastActiveAt: string | null
}

interface SessionSummaryPayload {
  members: SessionSummaryRow[]
  viewer: { canEndSessions: boolean }
}

/**
 * Ending one member's sessions (DVC-003 rules 1, 3, 4 and 5).
 *
 * The control is shown to everyone and refused in words next to it when the viewer is neither an
 * owner nor an admin: a control that vanishes teaches a person nothing, and the gate is the route
 * either way. The confirmation names the member, because ending the wrong person's sessions looks
 * exactly like ending the right one until somebody complains, and the result says how many
 * sessions ended and for whom so the actor is not left guessing whether it landed.
 */
function EndSessionsControl({
  locale,
  workspaceId,
  member,
  canEnd,
}: {
  locale: string
  workspaceId: string
  member: SessionSummaryRow
  canEnd: boolean
}) {
  const { t, dir } = useAppTranslator(locale)
  const client = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const [reason, setReason] = useState('')
  const [done, setDone] = useState<string | null>(null)
  const [refusal, setRefusal] = useState<string | null>(null)
  const end = useMutation({
    mutationFn: () =>
      apiSend<{ endedCount: number; displayName: string }>(
        `/api/workspaces/session-summary/end?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        { memberId: member.memberId, reason },
      ),
    onSuccess: (payload) => {
      setRefusal(null)
      setConfirming(false)
      setReason('')
      setDone(t('admin.sessions.ended', { count: payload.endedCount, name: payload.displayName }))
      void client.invalidateQueries({ queryKey: ['admin-console', 'session-summary'] })
    },
    onError: (error: unknown) => {
      setRefusal(writeFailureText(error, 'failure.what.change'))
    },
  })
  return (
    <div className="space-y-2" dir={dir}>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          disabled={!canEnd || end.isPending}
          onClick={() => {
            setConfirming(true)
            setDone(null)
          }}
        >
          {t('admin.sessions.end')}
        </Button>
        {!canEnd && (
          <span className="text-xs text-neutral-600 dark:text-neutral-300">
            {t('admin.sessions.endNotAllowed')}
          </span>
        )}
        {done && <span className="text-xs text-neutral-600 dark:text-neutral-300">{done}</span>}
      </div>
      {confirming && canEnd && (
        <div className="space-y-2 rounded border border-amber-500/60 p-2">
          <p className="text-xs text-start">
            {t('admin.sessions.endConfirm', { name: member.displayName })}
          </p>
          <TextArea
            label={t('admin.sessions.endReason')}
            rows={2}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button disabled={end.isPending || reason.trim() === ''} onClick={() => end.mutate()}>
              {t('admin.sessions.endGo', { name: member.displayName })}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              {t('admin.sessions.endCancel')}
            </Button>
          </div>
        </div>
      )}
      {refusal && <Callout tone="warning">{refusal}</Callout>}
    </div>
  )
}

/**
 * Member sessions (DVC-003 rule 2). Counts and times only: the route never sends an actor id, a
 * place or a device, so this panel cannot show one even by accident.
 */
function AdminSessionSummaryPanel({ locale }: { locale: string }) {
  const { t, dir } = useAppTranslator(locale)
  const { query: workspace, workspaceId } = useConsoleWorkspace()
  const sessions = useQuery<SessionSummaryPayload>({
    queryKey: ['admin-console', 'session-summary', workspaceId],
    enabled: workspaceId !== null,
    queryFn: () =>
      apiGet<SessionSummaryPayload>(
        `/api/workspaces/session-summary?workspaceId=${encodeURIComponent(workspaceId!)}`,
      ),
  })

  if (workspace.isPending || sessions.isPending) return <Pending dir={dir} />
  if (workspace.isError || sessions.isError || !sessions.data)
    return (
      <div dir={dir}>
        <Callout tone="warning">{t('admin.sessions.refused')}</Callout>
      </div>
    )

  const rows = sessions.data.members
  return (
    <Panel>
      <div className="space-y-3" dir={dir}>
        <h2 className="text-lg font-semibold text-start">{t('admin.sessions.title')}</h2>
        <p className="text-sm text-neutral-600 text-start dark:text-neutral-300">
          {t('admin.sessions.body')}
        </p>
        {rows.length === 0 ? (
          <Callout>{t('admin.sessions.none')}</Callout>
        ) : (
          <ul className="space-y-2">
            {rows.map((row) => (
              <li
                key={row.memberId}
                className="space-y-2 border-t border-neutral-200 pt-2 first:border-t-0 first:pt-0 dark:border-(--hub-border)"
              >
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-start">{row.displayName}</span>
                  <span className="text-neutral-600 dark:text-neutral-300">
                    {t('admin.sessions.active')}: {row.activeCount} ·{' '}
                    {t('admin.sessions.lastActive')}:{' '}
                    {row.lastActiveAt
                      ? formatMoment(row.lastActiveAt, locale, 'date-time', { numerals: 'latn' })
                      : '—'}
                  </span>
                </div>
                <EndSessionsControl
                  locale={locale}
                  workspaceId={workspaceId!}
                  member={row}
                  canEnd={sessions.data.viewer?.canEndSessions === true}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  )
}

/** The console: health, residency, agreement, member import, then the five security policies. */
export function AdminConsolePanel({ locale }: { locale?: string }) {
  const { t, dir } = useAppTranslator(locale)
  const [tab, setTab] = useState<'overview' | 'workspace'>('overview')
  const { workspaceId, workspaces, select, query: workspaceRead } = useConsoleWorkspace()
  const acting = workspaces.find((w) => w.id === workspaceId)

  const tabs = [
    { id: 'overview' as const, label: t('c8.tab.overview') },
    { id: 'workspace' as const, label: t('c8.tab.workspace') },
  ]

  return (
    <div className="space-y-6" dir={dir}>
      {/* Every panel below acts on one workspace, and the page used to say which one nowhere. The
          picker and the sentence under it are the answer, and they read the same hook the panels
          do, so what a reader sees is what the writes will use. */}
      {workspaces.length > 0 && (
        <div className="flex flex-wrap items-end gap-3">
          <SelectField
            label={t('c8.workspace.pick')}
            className="max-w-sm"
            value={workspaceId ?? ''}
            onChange={(e) => select(e.target.value)}
          >
            {workspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name ?? workspace.id}
              </option>
            ))}
          </SelectField>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            {t('c8.workspace.acting')}{' '}
            <strong>{acting?.name ?? workspaceId ?? t('c8.tab.noWorkspace')}</strong>
          </p>
        </div>
      )}
      <div
        role="tablist"
        aria-label={t('c8.tab.list')}
        className="flex gap-1 border-b border-neutral-200 dark:border-neutral-800"
      >
        {tabs.map((entry) => (
          <button
            key={entry.id}
            role="tab"
            type="button"
            aria-selected={tab === entry.id}
            onClick={() => setTab(entry.id)}
            className={
              tab === entry.id
                ? 'border-b-2 border-neutral-900 px-3 py-2 text-sm font-semibold text-neutral-900 dark:border-neutral-100 dark:text-neutral-100'
                : 'border-b-2 border-transparent px-3 py-2 text-sm text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-neutral-100'
            }
          >
            {entry.label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? (
        <div role="tabpanel" className="space-y-6">
          <AdminHealthPanel locale={locale} />
          <AdminSessionSummaryPanel locale={locale ?? currentAppLocale()} />
          <AdminResidencyPanel locale={locale} />
          <AdminAgreementsPanel locale={locale} />
          <AdminMemberImportPanel locale={locale} />
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-start">{t('admin.security.title')}</h2>
            <p className="text-sm text-neutral-600 text-start dark:text-neutral-300">
              {t('admin.security.body')}
            </p>
            <SecurityPolicyPanel locale={locale} />
          </section>
        </div>
      ) : (
        <div role="tabpanel" className="space-y-6">
          {workspaceId === null ? (
            <Panel>
              {/* `workspaceId` is null for two different reasons: the list answered empty, and the
                  list could not be read. The second drew "you are not a member of a workspace yet",
                  which is a statement about the person made from a request that never came back
                  (#7977). */}
              {workspaceRead.error !== null && workspaceRead.error !== undefined ? (
                <LocalizedLoadFailure
                  error={workspaceRead.error}
                  what={t('c8.tab.workspace')}
                  onRetry={() => void workspaceRead.refetch()}
                />
              ) : (
                <p className="text-sm text-neutral-600 text-start dark:text-neutral-300">
                  {t('c8.tab.noWorkspace')}
                </p>
              )}
            </Panel>
          ) : (
            <>
              <RestorePointsPanel workspaceId={workspaceId} t={t} />
              <StoragePanel workspaceId={workspaceId} t={t} />
              <ManagedPolicyPanel workspaceId={workspaceId} t={t} />
              <LimitWarningsPanel workspaceId={workspaceId} t={t} />
              <InviteMailPanel workspaceId={workspaceId} t={t} />
              <WorkspaceRulesPanel workspaceId={workspaceId} t={t} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
