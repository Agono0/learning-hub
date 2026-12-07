'use client'
/**
 * Exports (spec 15.42 roster, 15.89 audit log, 15.94 encryption). Two calm cards: the member
 * list, and the audit log over a date range with an optional password. Nothing runs on its
 * own; every file is made by a person pressing a button.
 *
 * The audit password is made here, shown once in a sheet, sent with the one request that
 * needs it, and dropped. The server never stores it, and neither does this component beyond
 * the lifetime of the sheet.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import type { Translator } from '@learning-hub/core/i18n/index'
import { generateExportPassword, MIN_EXPORT_PASSWORD_LENGTH } from '@learning-hub/core/admin-export'
import { Badge, Button, Callout, EmptyState, SelectField, Sheet, TextField, Toggle } from '@/ui'
import { l7, L7Error, type AuditExportRow, type ExportContext } from '@/lib/l7-api'
import { SecretOnce } from './SecretOnce'
import { BundlesCard } from './BundlesCard'
import './automations-lane-catalogs'

/** `YYYY-MM-DD` for a Date in the viewer's own timezone, so the picker shows local days. */
function localDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** `+02:00` style label for the viewer's current offset (shown beside the range). */
function offsetLabel(minutes: number): string {
  const sign = minutes >= 0 ? '+' : '-'
  const abs = Math.abs(minutes)
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`
}

export function ExportsPanel({ t }: { t: Translator['t'] }) {
  const [ctx, setCtx] = useState<ExportContext[] | null>(null)
  const [error, setError] = useState(false)
  const [workspaceId, setWorkspaceId] = useState('')
  const [actorId, setActorId] = useState('')

  useEffect(() => {
    l7.exportContext().then(
      (list) => {
        // A 200 is not a payload: the cards below render `ctx` as a list of workspaces, so a body
        // that is not that list (a proxy, a partial deploy, a handler answering `{}`) is a failed
        // read and takes the error card, not `ctx.length` on an object.
        if (!Array.isArray(list)) {
          setError(true)
          return
        }
        setCtx(list)
        const first = list[0]
        if (first) {
          setWorkspaceId(first.id)
          const members = Array.isArray(first.members) ? first.members : []
          setActorId(members.find((m) => m.role === 'owner')?.id ?? members[0]?.id ?? '')
        }
      },
      () => setError(true),
    )
  }, [])

  const ws = ctx?.find((w) => w.id === workspaceId)
  const actor = ws?.members?.find((m) => m.id === actorId)

  if (error) return <Callout tone="danger">{t('l7.common.error')}</Callout>
  if (ctx === null) return <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>
  if (ctx.length === 0) {
    return (
      <EmptyState title={t('l7.export.ctx.empty.title')}>
        {t('l7.export.ctx.empty.body')}
      </EmptyState>
    )
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={t('l7.export.ctx.workspace')}
          value={workspaceId}
          onChange={(e) => {
            const next = ctx.find((w) => w.id === e.target.value)
            setWorkspaceId(e.target.value)
            setActorId(
              next?.members?.find((m) => m.role === 'owner')?.id ?? next?.members?.[0]?.id ?? '',
            )
          }}
        >
          {ctx.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('l7.export.ctx.actor')}
          value={actorId}
          onChange={(e) => setActorId(e.target.value)}
        >
          {ws?.members?.map((m) => (
            <option key={m.id} value={m.id}>
              {m.displayName} ({m.role})
            </option>
          ))}
        </SelectField>
      </div>
      <RosterCard t={t} workspaceId={workspaceId} actorId={actorId} />
      <BundlesCard
        t={t}
        workspaceId={workspaceId}
        actorId={actorId}
        isOwner={actor?.role === 'owner'}
      />
      <AuditCard
        t={t}
        workspaceId={workspaceId}
        actorId={actorId}
        isOwner={actor?.role === 'owner'}
      />
    </div>
  )
}

/** The glass card both exports sit in: rounded, quiet border, room to breathe. */
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-3xl border border-neutral-200 bg-white/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-white/5">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}

/** Plain-language message for a failed export, from the server's stable code. */
function failure(t: Translator['t'], err: unknown): string {
  if (err instanceof L7Error && err.code) {
    // Written inside the call so the surface subset generator sees the family.
    const text = t(`l7.export.err.${err.code}`)
    if (!text.startsWith('l7.export.err.')) return text
  }
  return t('l7.common.error')
}

function RosterCard({
  t,
  workspaceId,
  actorId,
}: {
  t: Translator['t']
  workspaceId: string
  actorId: string
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <Card title={t('l7.export.roster.title')}>
      <p className="text-sm text-tertiary">{t('l7.export.roster.body')}</p>
      <p className="text-xs text-tertiary">{t('l7.export.roster.scope')}</p>
      {error && <Callout tone="danger">{error}</Callout>}
      <Button
        disabled={busy || !actorId}
        onClick={() => {
          setBusy(true)
          setError(null)
          l7.downloadRoster(workspaceId, actorId)
            .catch((err: unknown) => setError(failure(t, err)))
            .finally(() => setBusy(false))
        }}
      >
        {t('l7.export.roster.download')}
      </Button>
    </Card>
  )
}

function AuditCard({
  t,
  workspaceId,
  actorId,
  isOwner,
}: {
  t: Translator['t']
  workspaceId: string
  actorId: string
  isOwner: boolean
}) {
  const today = useMemo(() => new Date(), [])
  const [from, setFrom] = useState(() => localDay(new Date(today.getTime() - 29 * 86_400_000)))
  const [to, setTo] = useState(() => localDay(today))
  const [encrypt, setEncrypt] = useState(false)
  const [asking, setAsking] = useState(false)
  const [shown, setShown] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<number | null>(null)
  const [history, setHistory] = useState<AuditExportRow[] | null>(null)
  // getTimezoneOffset is minutes WEST of UTC; the API wants minutes EAST.
  const utcOffsetMinutes = -today.getTimezoneOffset()

  const loadHistory = useCallback(() => {
    if (!workspaceId) return
    l7.auditExports(workspaceId).then(setHistory, () => setHistory([]))
  }, [workspaceId])
  useEffect(loadHistory, [loadHistory])

  const run = (password?: string) => {
    setBusy(true)
    setError(null)
    setDone(null)
    l7.downloadAudit(workspaceId, { workspaceId, actorId, from, to, utcOffsetMinutes, password })
      .then((rows) => {
        setDone(rows)
        loadHistory()
      })
      .catch((err: unknown) => setError(failure(t, err)))
      .finally(() => setBusy(false))
  }

  return (
    <Card title={t('l7.export.audit.title')}>
      <p className="text-sm text-tertiary">{t('l7.export.audit.body')}</p>
      {!isOwner && <Callout tone="accent">{t('l7.export.audit.owner')}</Callout>}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label={t('l7.export.audit.from')}
          type="date"
          dir="ltr"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <TextField
          label={t('l7.export.audit.to')}
          type="date"
          dir="ltr"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
      </div>
      <p className="text-xs text-tertiary">
        {t('l7.export.audit.zone', { offset: offsetLabel(utcOffsetMinutes) })}
      </p>
      <Toggle label={t('l7.export.audit.encrypt')} checked={encrypt} onChange={setEncrypt} />
      {encrypt && <p className="text-xs text-tertiary">{t('l7.export.audit.encrypt.note')}</p>}
      {error && <Callout tone="danger">{error}</Callout>}
      {done !== null && (
        <Callout tone="success">{t('l7.export.audit.done', { rows: String(done) })}</Callout>
      )}
      <Button
        disabled={busy || !isOwner || !actorId || !from || !to}
        onClick={() => (encrypt ? setAsking(true) : run())}
      >
        {busy ? t('l7.export.audit.working') : t('l7.export.audit.download')}
      </Button>

      <div className="border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
        <h3 className="mb-2 text-sm font-medium">{t('l7.export.history.title')}</h3>
        {history === null && <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>}
        {history?.length === 0 && (
          <p className="text-sm text-tertiary">{t('l7.export.history.empty')}</p>
        )}
        <ul className="space-y-1">
          {history?.map((h, i) => (
            <li
              key={`${h.at}-${i}`}
              className="flex flex-wrap items-center gap-2 text-sm text-tertiary"
            >
              <Badge tone="neutral">{h.actor}</Badge>
              <span>
                {t('l7.export.history.row', {
                  when: formatMoment(new Date(h.at), currentAppLocale(), 'date-time') ?? '',
                  from: h.range?.from ?? '-',
                  to: h.range?.to ?? '-',
                  rows: String(h.range?.rows ?? 0),
                })}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {asking && (
        <PasswordSheet
          t={t}
          onClose={() => setAsking(false)}
          onChosen={(pw) => {
            setAsking(false)
            setShown(pw)
          }}
        />
      )}
      {/* The password is shown once, and the export only starts after the owner closes this. */}
      <SecretOnce
        open={shown !== null}
        title={t('l7.export.pw.title')}
        body={t('l7.export.pw.body')}
        value={shown ?? ''}
        onClose={() => {
          const pw = shown
          setShown(null)
          if (pw) run(pw)
        }}
        t={t}
      />
    </Card>
  )
}

/** Step one of the encrypted export: type a password or accept a generated one. */
function PasswordSheet({
  t,
  onClose,
  onChosen,
}: {
  t: Translator['t']
  onClose: () => void
  onChosen: (password: string) => void
}) {
  const [typed, setTyped] = useState('')
  const short = typed.length > 0 && typed.length < MIN_EXPORT_PASSWORD_LENGTH
  return (
    <Sheet
      open
      onClose={onClose}
      title={t('l7.export.pw.step.title')}
      closeLabel={t('l7.common.close')}
      footer={
        <Button
          disabled={short}
          onClick={() => onChosen(typed.length > 0 ? typed : generateExportPassword())}
        >
          {t('l7.export.pw.use')}
        </Button>
      }
    >
      <div className="space-y-3">
        <TextField
          label={t('l7.export.pw.label')}
          hint={t('l7.export.pw.hint')}
          dir="ltr"
          autoComplete="off"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
        {short && <Callout tone="warning">{t('l7.export.err.password_too_short')}</Callout>}
      </div>
    </Sheet>
  )
}
