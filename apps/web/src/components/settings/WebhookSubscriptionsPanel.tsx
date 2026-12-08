'use client'

/**
 * Settings / Developer: outbound webhook subscriptions (WMG-001 to WMG-003). The
 * subscriptions list shows each endpoint's derived health, failing first; a per-endpoint
 * delivery log opens inline with replay; rotate, disable and delete are two-stage typed
 * confirmations, and a created or rotated secret is shown once and held only in state.
 *
 * Mount: one line in app/settings/developer/page.tsx.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import type { Translator } from '@learning-hub/core/i18n/index'
import { ROTATION_OVERLAP_MS } from '@learning-hub/core/webhooks/endpoints'
import { DELIVERY_BODY_RETENTION_DAYS } from '@learning-hub/core/webhooks/manage'
import { MotionItem, MotionSurface } from '@/motion'
import { Badge, Button, Callout, SelectField, TextField } from '@/ui'
import { apiGet } from '@/lib/transport'
import {
  createEndpoint,
  deleteEndpoint,
  listDeliveries,
  listEndpoints,
  replayDelivery,
  rotateEndpoint,
  setEndpointEnabled,
  type DeliveryRow,
  type ManagedEndpoint,
} from '@/lib/webhooks-manage-api'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

/** The translate function: what a child panel gets, while the translator object stays here. */
type Translate = Translator['t']
type Confirm = 'rotate' | 'disable' | 'delete' | null

const HEALTH_TONE = { healthy: 'success', failing: 'warning', 'dead-lettered': 'danger' } as const
const HEALTH_KEY = {
  healthy: 'l7.wmg.health.healthy',
  failing: 'l7.wmg.health.failing',
  'dead-lettered': 'l7.wmg.health.dead',
} as const

function SecretCallout({ t, secret }: { t: Translate; secret: string }) {
  return (
    <Callout tone="accent">
      <p className="text-sm">{t('l7.wmg.secret.once')}</p>
      <code
        dir="ltr"
        className="mt-1 block select-all break-all rounded border px-3 py-2 font-mono text-xs"
      >
        {secret}
      </code>
    </Callout>
  )
}

export function DeliveryLog({
  t,
  workspaceId,
  endpoint,
}: {
  t: Translate
  workspaceId: string
  endpoint: ManagedEndpoint
}) {
  const [rows, setRows] = useState<DeliveryRow[] | null>(null)
  const [replayed, setReplayed] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => {
    // A retry has to be able to change the answer: clear the failure before asking again, or the
    // notice stays on screen over rows that arrived.
    setFailed(false)
    listDeliveries(workspaceId, endpoint.id)
      .then(setRows)
      .catch(() => setFailed(true))
  }, [workspaceId, endpoint.id])
  useEffect(load, [load])

  return (
    <MotionSurface id="webhooks.delivery-log" className="mt-2">
      {failed ? (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-danger-text">
            {t('l7.wmg.error')}
          </p>
          <Button variant="secondary" onClick={load}>
            {t('l7.wmg.retry')}
          </Button>
        </div>
      ) : rows === null ? (
        <p className="text-sm opacity-70">{t('l7.wmg.loading')}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm opacity-70">{t('l7.wmg.deliveries.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((d) => (
            <li
              key={d.id}
              className="rounded border border-neutral-200 p-2 text-xs dark:border-neutral-700"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={
                    d.status === 'succeeded'
                      ? 'success'
                      : d.status === 'failed'
                        ? 'danger'
                        : 'warning'
                  }
                  dot
                >
                  {d.status}
                </Badge>
                <span>
                  {t('l7.wmg.delivery.attempt')} {d.attempt}
                </span>
                <span>
                  {t('l7.wmg.delivery.response')} {d.responseStatus ?? '—'}
                </span>
                <time dateTime={new Date(d.createdAt).toISOString()}>
                  {formatMoment(new Date(d.createdAt), currentAppLocale(), 'date-time') ?? ''}
                </time>
                {d.isTest ? <Badge tone="cyan">{t('l7.wmg.delivery.test')}</Badge> : null}
                {d.body !== null ? (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      replayDelivery(workspaceId, endpoint.id, d.id)
                        .then((r) => {
                          setReplayed(r.deliveryKey)
                          load()
                        })
                        .catch(() => setFailed(true))
                    }
                  >
                    {t('l7.wmg.delivery.replay')}
                  </Button>
                ) : null}
              </div>
              {d.body === null ? (
                <p className="mt-1 opacity-70">
                  {t('l7.wmg.delivery.trimmed', { days: DELIVERY_BODY_RETENTION_DAYS })}
                </p>
              ) : (
                <pre
                  dir="ltr"
                  className="mt-1 max-h-24 overflow-auto rounded bg-neutral-100 p-2 font-mono dark:bg-neutral-800"
                >
                  {d.body.slice(0, 400)}
                </pre>
              )}
            </li>
          ))}
        </ul>
      )}
      {replayed ? (
        <p role="status" dir="auto" className="mt-1 text-xs opacity-80">
          {t('l7.wmg.delivery.replayed')} <bdi dir="ltr">{replayed}</bdi>
        </p>
      ) : null}
    </MotionSurface>
  )
}

export function WebhookSubscriptionsPanel() {
  const { t, dir } = useAppTranslator()
  const [workspaces, setWorkspaces] = useState<{ id: string; name: string }[]>([])
  const [workspaceId, setWorkspaceId] = useState('')
  const [endpoints, setEndpoints] = useState<ManagedEndpoint[] | null>(null)
  const [secret, setSecret] = useState<string | null>(null)
  const [url, setUrl] = useState('')
  const [events, setEvents] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [confirm, setConfirm] = useState<{ id: string; action: Confirm }>({ id: '', action: null })
  const [openLog, setOpenLog] = useState<string | null>(null)

  useEffect(() => {
    apiGet<{ workspaces?: { id: string; name: string }[] }>('/api/workspaces')
      .then((b) => {
        const rows = b.workspaces ?? []
        setWorkspaces(rows)
        if (rows[0] && !workspaceId) setWorkspaceId(rows[0].id)
      })
      .catch(() => setFailed(true))
    // Mount-only load: the workspace list does not change under this panel.
  }, [])

  const load = useCallback(() => {
    if (!workspaceId) return
    listEndpoints(workspaceId)
      .then(setEndpoints)
      .catch(() => setFailed(true))
  }, [workspaceId])
  useEffect(load, [load])

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setFailed(false)
    try {
      await action()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
      setConfirm({ id: '', action: null })
    }
  }

  const asking = (id: string, action: Confirm) => confirm.id === id && confirm.action === action

  return (
    <section dir={dir} className="space-y-4" aria-labelledby="wmg-title">
      <div>
        <h2 id="wmg-title" className="text-lg font-semibold">
          {t('l7.wmg.title')}
        </h2>
        <p className="text-sm opacity-80">{t('l7.wmg.body')}</p>
      </div>

      <SelectField
        label={t('l7.wmg.workspace')}
        value={workspaceId}
        onChange={(e) => setWorkspaceId(e.target.value)}
      >
        {workspaces.length === 0 ? <option value="">{t('l7.wmg.pickWorkspace')}</option> : null}
        {workspaces.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </SelectField>

      {secret ? <SecretCallout t={t} secret={secret} /> : null}
      {failed ? (
        <p role="alert" className="text-sm text-danger-text">
          {t('l7.wmg.error')}
        </p>
      ) : null}

      <form
        className="space-y-2 rounded border border-neutral-200 p-3 dark:border-neutral-700"
        onSubmit={(e) => {
          e.preventDefault()
          void run(async () => {
            const out = await createEndpoint(
              workspaceId,
              url,
              events
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            )
            setSecret(out.secret)
            setUrl('')
            setEvents('')
            load()
          })
        }}
      >
        <h3 className="text-sm font-semibold">{t('l7.wmg.create.title')}</h3>
        <TextField
          label={t('l7.wmg.create.url')}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          requiredLabel={t('s39.field.required')}
        />
        <TextField
          label={t('l7.wmg.create.events')}
          value={events}
          onChange={(e) => setEvents(e.target.value)}
          required
          requiredLabel={t('s39.field.required')}
        />
        <Button type="submit" loading={busy} disabled={!workspaceId}>
          {busy ? t('l7.wmg.create.busy') : t('l7.wmg.create.submit')}
        </Button>
      </form>

      {endpoints === null ? (
        <p className="text-sm opacity-70">{t('l7.wmg.loading')}</p>
      ) : endpoints.length === 0 ? (
        <p className="text-sm opacity-70">{t('l7.wmg.empty')}</p>
      ) : (
        <MotionSurface id="webhooks.manage-list" as="ul" className="space-y-3">
          {endpoints.map((ep, i) => (
            <MotionItem key={ep.id} index={i}>
              <article className="space-y-2 rounded border border-neutral-200 p-3 dark:border-neutral-700">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={HEALTH_TONE[ep.health]} dot pulse={ep.health === 'failing'}>
                    {t(HEALTH_KEY[ep.health])}
                  </Badge>
                  <span dir="ltr" className="break-all font-mono text-sm">
                    {ep.url}
                  </span>
                </div>
                <p className="text-xs opacity-70">
                  {ep.events.join(', ')} · {t('l7.wmg.lastDelivery')}:{' '}
                  {ep.lastDeliveryAt
                    ? (formatMoment(new Date(ep.lastDeliveryAt), currentAppLocale(), 'date-time') ??
                      '')
                    : t('l7.wmg.never')}
                </p>
                {ep.rotating && ep.secretPrevExpiresAt ? (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    {t('l7.wmg.rotating')}{' '}
                    {formatMoment(
                      new Date(ep.secretPrevExpiresAt),
                      currentAppLocale(),
                      'date-time',
                    ) ?? ''}
                  </p>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => setOpenLog(openLog === ep.id ? null : ep.id)}
                  >
                    {openLog === ep.id ? t('l7.wmg.deliveries.hide') : t('l7.wmg.deliveries')}
                  </Button>
                  {asking(ep.id, 'rotate') ? (
                    <>
                      <span className="text-xs">
                        {t('l7.wmg.rotate.confirm', { hours: ROTATION_OVERLAP_MS / 3_600_000 })}
                      </span>
                      <Button
                        loading={busy}
                        onClick={() =>
                          run(async () => {
                            const out = await rotateEndpoint(workspaceId, ep.id)
                            setSecret(out.secret)
                            load()
                          })
                        }
                      >
                        {t('l7.wmg.rotate.yes')}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => setConfirm({ id: '', action: null })}
                      >
                        {t('l7.wmg.cancel')}
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => setConfirm({ id: ep.id, action: 'rotate' })}
                    >
                      {t('l7.wmg.rotate')}
                    </Button>
                  )}
                  {ep.enabled ? (
                    asking(ep.id, 'disable') ? (
                      <>
                        <span className="text-xs">{t('l7.wmg.disable.warn')}</span>
                        <Button
                          loading={busy}
                          onClick={() =>
                            run(async () =>
                              setEndpointEnabled(workspaceId, ep.id, false).then(load),
                            )
                          }
                        >
                          {t('l7.wmg.disable.yes')}
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => setConfirm({ id: '', action: null })}
                        >
                          {t('l7.wmg.cancel')}
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="secondary"
                        onClick={() => setConfirm({ id: ep.id, action: 'disable' })}
                      >
                        {t('l7.wmg.disable')}
                      </Button>
                    )
                  ) : (
                    <Button
                      loading={busy}
                      onClick={() =>
                        run(async () => setEndpointEnabled(workspaceId, ep.id, true).then(load))
                      }
                    >
                      {t('l7.wmg.enable')}
                    </Button>
                  )}
                  {asking(ep.id, 'delete') ? (
                    <>
                      <span className="text-xs">{t('l7.wmg.delete.warn')}</span>
                      <Button
                        loading={busy}
                        onClick={() =>
                          run(async () => deleteEndpoint(workspaceId, ep.id).then(load))
                        }
                      >
                        {t('l7.wmg.delete.yes')}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => setConfirm({ id: '', action: null })}
                      >
                        {t('l7.wmg.cancel')}
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => setConfirm({ id: ep.id, action: 'delete' })}
                    >
                      {t('l7.wmg.delete')}
                    </Button>
                  )}
                </div>

                {openLog === ep.id ? (
                  <DeliveryLog t={t} workspaceId={workspaceId} endpoint={ep} />
                ) : null}
              </article>
            </MotionItem>
          ))}
        </MotionSurface>
      )}
    </section>
  )
}
