'use client'

/**
 * Inbound webhook endpoints (spec 14.6 WHK-007): the workspace's receivers for another service's
 * call. The list shows the label, the scheme, the URL the owner copies once at creation, the last
 * call's time and outcome (rule 7), and the enable, rotate, test and delete actions. A token or
 * secret is only ever rendered in the one-time panel right after a creation or a rotation.
 */
import { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Callout, EmptyState, SelectField, Skeleton, TextField, Toggle } from '@/ui'
import { ConfirmDialog } from '@/ui/ConfirmDialog'
import { MotionItem, MotionSurface } from '@/motion'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import {
  inboundWebhooksApi,
  type InboundCreated,
  type InboundEndpointView,
} from '@/lib/webhooks-api'
import { useAppTranslator } from '@/lib/use-app-translator'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import './settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

interface WorkspaceRow {
  id: string
  name: string
}

export function InboundEndpointsPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [workspaceId, setWorkspaceId] = useState('')
  const [endpoints, setEndpoints] = useState<InboundEndpointView[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [label, setLabel] = useState('')
  const [scheme, setScheme] = useState<'path' | 'signature'>('path')
  const [once, setOnce] = useState<InboundCreated | null>(null)
  const [rotated, setRotated] = useState(false)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  // Rotating kills the old address the moment the new one exists, and deleting kills it at once.
  // Neither is asked for twice by accident: the row's button opens a dialog that names the
  // endpoint and says what stops working.
  const [pending, setPending] = useState<{
    ep: InboundEndpointView
    action: 'rotate' | 'delete'
  } | null>(null)

  useEffect(() => {
    let alive = true
    apiGet<{ workspaces?: WorkspaceRow[] }>('/api/workspaces')
      .then((body) => {
        if (!alive) return
        setWorkspaceId((cur) => cur || (body.workspaces?.[0]?.id ?? ''))
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [])

  const load = useCallback((ws: string) => {
    if (!ws) return
    // A read that succeeds clears the banner a previous one raised. Before this, one failed call
    // left the danger Callout up for the rest of the session, so the page kept reporting a fault
    // that had already been recovered from.
    inboundWebhooksApi.list(ws).then(
      (rows) => {
        setEndpoints(rows)
        setFailed(false)
      },
      () => setFailed(true),
    )
  }, [])

  useEffect(() => load(workspaceId), [workspaceId, load])

  const refresh = (ws: string) => load(ws)

  const create = () => {
    if (!workspaceId || !label.trim()) return
    setBusy(true)
    inboundWebhooksApi.create({ workspaceId, label: label.trim(), scheme }).then(
      (out) => {
        setOnce(out)
        setRotated(false)
        setLabel('')
        setBusy(false)
        refresh(workspaceId)
      },
      () => {
        setFailed(true)
        setBusy(false)
      },
    )
  }

  const rotate = (id: string) => {
    setBusy(true)
    inboundWebhooksApi.rotate(id, workspaceId).then(
      (out) => {
        setOnce(out)
        // Rule 10: the old path is dead the moment the new one exists; the panel says so.
        setRotated(true)
        setBusy(false)
        refresh(workspaceId)
      },
      () => {
        setFailed(true)
        setBusy(false)
      },
    )
  }

  // The address is the one thing on this page that exists only in this moment: the row stores a
  // hash of the token, so nothing can show it again. It is printed with its origin, because a bare
  // `/api/hooks/...` path is not something a person can paste into another service.
  const address =
    typeof window === 'undefined'
      ? ''
      : `${window.location.origin}/api/hooks/${once?.pathToken ?? ''}`
  const copyAddress = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return
    navigator.clipboard.writeText(address).then(
      () => setCopied(true),
      () => setCopied(false),
    )
  }

  const remove = (id: string) => {
    setBusy(true)
    inboundWebhooksApi.remove(id, workspaceId).then(
      () => {
        setBusy(false)
        refresh(workspaceId)
      },
      () => {
        setFailed(true)
        setBusy(false)
      },
    )
  }

  return (
    <GlassPanel as="section" radius={24} className="p-4 sm:p-5">
      <h2 className="text-base font-medium">{t('l7.inbound.title')}</h2>
      <p className="mt-1 text-xs text-tertiary">{t('l7.inbound.subtitle')}</p>

      {failed && <Callout tone="danger">{t('l7.inbound.error')}</Callout>}

      {once && (
        <Callout tone="accent">
          <p className="text-sm font-medium">
            {t(rotated ? 'l7.inbound.rotated.once' : 'l7.inbound.created.once')}
          </p>
          <p className="mt-1 break-all font-mono text-xs" dir="ltr">
            {address}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Button variant="ghost" onClick={copyAddress}>
              {t(copied ? 'l7.inbound.copied' : 'l7.inbound.copy')}
            </Button>
            <span className="text-xs">{t('l7.inbound.once.hint')}</span>
          </div>
          {once.secret && (
            <p className="mt-1 break-all font-mono text-xs" dir="ltr">
              {once.secret}
            </p>
          )}
          {rotated && <p className="mt-1 text-xs">{t('l7.inbound.rotated.warn')}</p>}
        </Callout>
      )}

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <TextField
          label={t('l7.inbound.label.label')}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <SelectField
          label={t('l7.inbound.scheme.label')}
          value={scheme}
          onChange={(e) => setScheme(e.target.value as 'path' | 'signature')}
        >
          <option value="path">{t('l7.inbound.scheme.path')}</option>
          <option value="signature">{t('l7.inbound.scheme.signature')}</option>
        </SelectField>
        <Button disabled={busy || !workspaceId || !label.trim()} onClick={create}>
          {t('l7.inbound.create')}
        </Button>
      </div>

      {endpoints === null ? (
        <Skeleton className="mt-4 h-20" />
      ) : endpoints.length === 0 ? (
        <EmptyState title={t('l7.inbound.empty.title')}>
          <p className="text-xs">{t('l7.inbound.empty.hint')}</p>
        </EmptyState>
      ) : (
        <MotionSurface id="webhooks.inbound-list" as="ul" className="mt-4 space-y-2">
          {endpoints.map((ep, i) => (
            <MotionItem key={ep.id} index={i}>
              <EndpointRow
                t={t}
                ep={ep}
                busy={busy}
                onToggle={(enabled) =>
                  inboundWebhooksApi.setEnabled(ep.id, workspaceId, enabled).then(
                    () => refresh(workspaceId),
                    () => setFailed(true),
                  )
                }
                onRotate={() => setPending({ ep, action: 'rotate' })}
                onTest={() =>
                  inboundWebhooksApi.test(ep.id, workspaceId).then(
                    () => refresh(workspaceId),
                    () => setFailed(true),
                  )
                }
                onDelete={() => setPending({ ep, action: 'delete' })}
              />
            </MotionItem>
          ))}
        </MotionSurface>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={
          pending
            ? t(
                pending.action === 'rotate'
                  ? 'l7.inbound.rotate.confirm.title'
                  : 'l7.inbound.delete.confirm.title',
                { label: pending.ep.label },
              )
            : ''
        }
        description={
          pending
            ? t(
                pending.action === 'rotate'
                  ? 'l7.inbound.rotate.confirm.body'
                  : 'l7.inbound.delete.confirm.body',
              )
            : undefined
        }
        confirmLabel={t(pending?.action === 'delete' ? 'l7.inbound.delete' : 'l7.inbound.rotate')}
        cancelLabel={t('l7.inbound.cancel')}
        destructive={pending?.action === 'delete'}
        pending={busy}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return
          const { ep, action } = pending
          setPending(null)
          if (action === 'rotate') rotate(ep.id)
          else remove(ep.id)
        }}
      />
    </GlassPanel>
  )
}

function EndpointRow({
  t,
  ep,
  busy,
  onToggle,
  onRotate,
  onTest,
  onDelete,
}: {
  t: Translator['t']
  ep: InboundEndpointView
  busy: boolean
  onToggle: (enabled: boolean) => void
  onRotate: () => void
  onTest: () => void
  onDelete: () => void
}) {
  return (
    <li className="rounded-2xl border border-subtle p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium">{ep.label}</p>
          <p className="text-xs text-tertiary">
            {t(`l7.inbound.scheme.${ep.scheme}`)} ·{' '}
            {ep.lastCalledAt
              ? ep.lastStatus
                ? t('l7.inbound.last.called', {
                    when:
                      formatMoment(new Date(ep.lastCalledAt), currentAppLocale(), 'date-time') ??
                      '',
                    status: ep.lastStatus,
                  })
                : // A call with no recorded outcome is not a successful one. The old code said
                  // "ok" for a status it had never read.
                  t('l7.inbound.last.calledUnknown', {
                    when:
                      formatMoment(new Date(ep.lastCalledAt), currentAppLocale(), 'date-time') ??
                      '',
                  })
              : t('l7.inbound.last.never')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Toggle label={t('l7.inbound.enabled')} checked={ep.enabled} onChange={onToggle} />
          <Button variant="ghost" disabled={busy} onClick={onTest}>
            {t('l7.inbound.test')}
          </Button>
          <Button variant="ghost" disabled={busy} onClick={onRotate}>
            {t('l7.inbound.rotate')}
          </Button>
          <Button variant="danger" disabled={busy} onClick={onDelete}>
            {t('l7.inbound.delete')}
          </Button>
        </div>
      </div>
    </li>
  )
}
