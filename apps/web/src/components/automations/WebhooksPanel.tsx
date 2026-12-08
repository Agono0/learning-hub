'use client'
/**
 * Webhook endpoints (WHK-001, WHK-003, WHK-004). Lists endpoints with their state, last
 * delivery and last failure, and a create sheet that shows the signing secret once. A
 * disabled endpoint says so, and says that turning it back on does not replay what it missed.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import type { Translator } from '@learning-hub/core/i18n/index'
import { Badge, Button, Callout, EmptyState, Sheet, TextField } from '@/ui'
import { useConfirm } from '@/components/ui/use-confirm'
import { l7, type DeliveryView, type EndpointView } from '@/lib/l7-api'
import { SecretOnce } from './SecretOnce'
import './automations-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

export function WebhooksPanel({
  t,
  workspaceId,
}: {
  t: Translator['t']
  /** The workspace whose rules, endpoints or keys this panel shows. */
  workspaceId: string
}) {
  const [list, setList] = useState<EndpointView[] | null>(null)
  const [error, setError] = useState(false)
  const [creating, setCreating] = useState(false)
  const [secret, setSecret] = useState<string | null>(null)
  const [deliveries, setDeliveries] = useState<Record<string, DeliveryView[]>>({})
  const { ask, confirmDialog } = useConfirm()

  const load = useCallback(() => {
    setError(false)
    l7.endpoints(workspaceId).then(setList, () => setError(true))
  }, [])
  useEffect(load, [load])

  const when = (ms: number | null) =>
    ms === null
      ? t('l7.hooks.never')
      : (formatMoment(new Date(ms), currentAppLocale(), 'date-time') ?? '')

  const remove = async (e: EndpointView) => {
    if (
      !(await ask({
        title: t('l7.hooks.delete.title'),
        description: t('l7.hooks.delete.body'),
        confirmLabel: t('l7.common.delete'),
        cancelLabel: t('l7.common.cancel'),
        destructive: true,
      }))
    )
      return
    await l7.deleteEndpoint(workspaceId, e.id).catch(() => setError(true))
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setCreating(true)}>{t('l7.hooks.new')}</Button>
      </div>
      {error && <Callout tone="danger">{t('l7.common.error')}</Callout>}
      {list === null && !error && <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>}
      {list?.length === 0 && (
        <EmptyState title={t('l7.hooks.empty.title')}>{t('l7.hooks.empty.body')}</EmptyState>
      )}
      <ul className="space-y-3">
        {list?.map((e) => (
          <li
            key={e.id}
            data-testid="l7-endpoint"
            className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <code dir="ltr" className="min-w-0 break-all text-sm">
                {e.url}
              </code>
              <Badge tone={e.enabled ? 'success' : 'warning'}>
                {e.enabled ? t('l7.common.on') : t('l7.common.off')}
              </Badge>
            </div>
            <div className="mt-1 text-xs text-tertiary" dir="ltr">
              {e.events.join(', ')}
            </div>
            <div className="mt-2 text-sm text-tertiary">
              {t('l7.hooks.lastDelivery', { when: when(e.lastDeliveryAt) })}
            </div>
            {e.lastFailureReason && (
              <div className="text-sm text-tertiary">
                {t('l7.hooks.lastFailure', { reason: e.lastFailureReason })}
              </div>
            )}
            {!e.enabled && e.disabledAt !== null && (
              <Callout tone="warning">{t('l7.hooks.disabled')}</Callout>
            )}
            {e.rotating && (
              <div className="text-sm text-tertiary">{t('l7.hooks.rotating', { hours: 24 })}</div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() =>
                  void l7
                    .patchEndpoint(workspaceId, e.id, { enabled: !e.enabled })
                    .then(load, () => setError(true))
                }
              >
                {e.enabled ? t('l7.hooks.disable') : t('l7.hooks.enable')}
              </Button>
              <Button
                variant="ghost"
                onClick={() =>
                  void l7.rotateEndpoint(workspaceId, e.id).then(
                    (r) => {
                      setSecret(r.secret)
                      load()
                    },
                    () => setError(true),
                  )
                }
              >
                {t('l7.hooks.rotate')}
              </Button>
              <Button
                variant="ghost"
                onClick={() =>
                  void l7.deliveries(workspaceId, e.id).then(
                    (d) => setDeliveries((m) => ({ ...m, [e.id]: d })),
                    () => setError(true),
                  )
                }
              >
                {t('l7.hooks.deliveries')}
              </Button>
              <Button variant="ghost" onClick={() => void remove(e)}>
                {t('l7.common.delete')}
              </Button>
            </div>
            {deliveries[e.id] && (
              <ul className="mt-2 space-y-1 text-sm">
                {deliveries[e.id]!.length === 0 && (
                  <li className="text-tertiary">{t('l7.hooks.deliveries.none')}</li>
                )}
                {deliveries[e.id]!.map((d) => (
                  <li key={d.id} className="flex items-center gap-2">
                    <Badge
                      tone={
                        d.status === 'succeeded'
                          ? 'success'
                          : d.status === 'retrying'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      <bdi dir="auto">{d.responseStatus ?? '-'}</bdi>
                    </Badge>
                    <span className="text-tertiary">
                      <bdi dir="ltr">#{d.attempt}</bdi>{' '}
                      <bdi dir="ltr">
                        {formatMoment(new Date(d.createdAt), currentAppLocale(), 'date-time') ?? ''}
                      </bdi>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {creating && (
        <EndpointSheet
          t={t}
          workspaceId={workspaceId}
          onClose={() => setCreating(false)}
          onCreated={(s) => {
            setCreating(false)
            setSecret(s)
            load()
          }}
        />
      )}
      <SecretOnce
        open={secret !== null}
        title={t('l7.hooks.secret.title')}
        body={t('l7.hooks.secret.body')}
        value={secret ?? ''}
        onClose={() => setSecret(null)}
        t={t}
      />
      {confirmDialog}
    </div>
  )
}

function EndpointSheet({
  t,
  workspaceId,
  onClose,
  onCreated,
}: {
  workspaceId: string
  t: Translator['t']
  onClose: () => void
  onCreated: (secret: string) => void
}) {
  const [url, setUrl] = useState('')
  const [all, setAll] = useState<string[]>([])
  const [picked, setPicked] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    l7.catalog(workspaceId).then(setAll, () => setError(t('l7.common.error')))
  }, [t])
  const save = async () => {
    setError(null)
    try {
      const r = await l7.createEndpoint(workspaceId, url, picked)
      onCreated(r.secret)
    } catch (err) {
      setError(writeFailureText(err, 'failure.what.change'))
    }
  }
  return (
    <Sheet
      open
      onClose={onClose}
      title={t('l7.hooks.new')}
      closeLabel={t('l7.common.close')}
      footer={<Button onClick={() => void save()}>{t('l7.common.create')}</Button>}
    >
      <div className="space-y-3">
        <TextField
          label={t('l7.hooks.url')}
          hint={t('l7.hooks.url.hint')}
          dir="ltr"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <fieldset>
          <legend className="mb-1 text-sm font-medium">{t('l7.hooks.events')}</legend>
          <div className="space-y-1">
            {all.map((ev) => (
              <label
                key={ev}
                className="flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11"
                dir="ltr"
              >
                <input
                  type="checkbox"
                  checked={picked.includes(ev)}
                  onChange={(e) =>
                    setPicked((p) => (e.target.checked ? [...p, ev] : p.filter((x) => x !== ev)))
                  }
                />
                {ev}
              </label>
            ))}
          </div>
        </fieldset>
        {/* The boundary, stated where an integrator looks: billing, sign-in and
            audit events are never sent to a URL, and the no is ours to say
            rather than something to infer from a missing checkbox (WNX-001). */}
        <p className="text-xs text-tertiary" dir="auto">
          {t('l7.hooks.catalog.exclusion')}
        </p>
        {error && <Callout tone="danger">{error}</Callout>}
      </div>
    </Sheet>
  )
}
