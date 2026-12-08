'use client'

/**
 * Integrity, retention, denials and saved filters for the audit screen (PRM-043, PRM-041,
 * PRM-047, PRM-045). Shown only to a reader who can read the whole log. All values come from
 * `/api/admin/audit/*`; this file draws them and forwards input.
 */
import { useCallback, useEffect, useState } from 'react'
import { ShieldCheck, Trash2 } from 'lucide-react'
import { Button, Callout, TextField } from '@/ui'
import { ReadOutcome } from '@/components/ReadOutcome'
import { apiGet, apiSend } from '@/lib/transport'
import type { ReadResult } from '@/lib/read-state'
import { useStoredSetting } from '@/lib/settings-store'
import type { AuditFilterState } from '@/lib/workspace-audit-controller'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import '@/ui/lane-catalogs/subsets/src-components--l5c-permissions-audit'

interface Summary {
  retentionDays: number
  lastVerify: { at: string; checked: number; ok: boolean; capped: boolean } | null
  denials: { count: number; capabilities: string[]; latestAt: string | null }
}
interface Saved {
  id: string
  name: string
  filter: Partial<AuditFilterState>
}

export function AuditIntegrityPanel(props: {
  workspaceId: string
  viewerId: string
  filter: AuditFilterState
  onApply: (f: Partial<AuditFilterState>) => void
}) {
  const { workspaceId, viewerId, filter, onApply } = props
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // The panel drew nothing at all for a read that failed: `summary` stayed null and the whole
  // section returned null, so "the audit summary could not be read" and "you are not allowed to
  // see it" and "it is still loading" were the same blank space (#2854). One read, one state.
  const [read, setRead] = useState<ReadResult<{ summary: Summary; saved: Saved[] }>>({
    status: 'loading',
  })
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<'verify' | 'filter' | null>(null)

  const refresh = useCallback(async () => {
    if (!workspaceId || !viewerId) return
    const q = { workspaceId, viewerMemberId: viewerId }
    try {
      const [s, f] = await Promise.all([
        apiGet<Summary>('/api/admin/audit/summary', q),
        apiGet<{ filters: Saved[] }>('/api/admin/audit/filters', q),
      ])
      setRead({ status: 'ready', data: { summary: s, saved: f.filters } })
    } catch (error) {
      setRead({ status: 'failed', error })
    }
  }, [workspaceId, viewerId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const when = (iso: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
      new Date(iso),
    )

  const verify = async () => {
    setBusy(true)
    setError(null)
    try {
      await apiSend('/api/admin/audit/verify', 'POST', { workspaceId, viewerMemberId: viewerId })
      await refresh()
    } catch {
      setError('verify')
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    if (!name.trim()) return
    setError(null)
    try {
      await apiSend('/api/admin/audit/filters', 'POST', {
        workspaceId,
        viewerMemberId: viewerId,
        name: name.trim(),
        filter: {
          actors: filter.actors,
          actions: filter.actions,
          target: filter.target,
        },
      })
      setName('')
      await refresh()
    } catch {
      setError('filter')
    }
  }

  const remove = async (id: string) => {
    await apiSend(
      `/api/admin/audit/filters?${new URLSearchParams({ workspaceId, viewerMemberId: viewerId, id })}`,
      'DELETE',
    )
    await refresh()
  }

  const body = (data: { summary: Summary; saved: Saved[] }) => {
    const v = data.summary.lastVerify
    const verdict = !v
      ? t('auditTrail.integrity.never')
      : !v.ok
        ? t('auditTrail.integrity.broken', { when: when(v.at) })
        : t(v.capped ? 'auditTrail.integrity.okCapped' : 'auditTrail.integrity.ok', {
            n: v.checked,
            when: when(v.at),
          })

    return (
      <GlassPanel
        as="section"
        radius={24}
        className="space-y-4 p-4 sm:p-5"
        aria-label={t('auditTrail.integrity.heading')}
      >
        {data.summary.denials.count > 0 && (
          <Callout tone="warning">
            {t('auditTrail.denials.banner', {
              n: data.summary.denials.count,
              what: data.summary.denials.capabilities.join(', '),
            })}
          </Callout>
        )}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 className="flex items-center gap-2 text-sm font-medium">
              <ShieldCheck aria-hidden className="size-4" />
              {t('auditTrail.integrity.heading')}
            </h2>
            <p className={v && !v.ok ? 'text-sm text-danger' : 'text-sm'}>{verdict}</p>
            <p className="text-xs text-faint">{t('auditTrail.integrity.note')}</p>
            <p className="text-xs text-faint">
              {t('auditTrail.retention.line', { days: data.summary.retentionDays })}
            </p>
          </div>
          <Button variant="ghost" onClick={() => void verify()} disabled={busy} aria-busy={busy}>
            {busy ? t('auditTrail.integrity.verifying') : t('auditTrail.integrity.verify')}
          </Button>
        </div>
        {error === 'verify' && <Callout tone="danger">{t('auditTrail.integrity.failed')}</Callout>}

        <div className="space-y-2 border-t border-neutral-200 dark:border-white/10 pt-4">
          <h3 className="label">{t('auditTrail.filters.heading')}</h3>
          {data.saved.length === 0 ? (
            <p className="text-xs text-faint">{t('auditTrail.filters.empty')}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {data.saved.map((f) => (
                <li
                  key={f.id}
                  className="flex items-center gap-1 rounded-full border border-neutral-200 dark:border-white/15 ps-3"
                >
                  <button
                    type="button"
                    className="text-xs"
                    aria-label={t('auditTrail.filters.apply', { name: f.name })}
                    onClick={() => onApply(f.filter)}
                  >
                    {f.name}
                  </button>
                  <button
                    type="button"
                    className="p-2 text-faint hover:text-body [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                    aria-label={t('auditTrail.filters.delete', { name: f.name })}
                    onClick={() => void remove(f.id)}
                  >
                    <Trash2 aria-hidden className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-48 flex-1">
              <TextField
                label={t('auditTrail.filters.name')}
                value={name}
                maxLength={80}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <Button variant="ghost" onClick={() => void save()} disabled={!name.trim()}>
              {t('auditTrail.filters.save')}
            </Button>
          </div>
          {error === 'filter' && <Callout tone="danger">{t('auditTrail.filters.failed')}</Callout>}
        </div>
      </GlassPanel>
    )
  }

  return (
    <ReadOutcome
      state={read}
      what={t('auditTrail.integrity.heading')}
      onRetry={() => void refresh()}
    >
      {body}
    </ReadOutcome>
  )
}
