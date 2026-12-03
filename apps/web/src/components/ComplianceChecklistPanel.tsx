'use client'

/**
 * The owner compliance checklist (spec 15.32, CPL-001 to CPL-003). One screen that reads the real
 * controls at read time and says what it is: a summary of the controls this workspace has, not a
 * legal determination, and not a score. Every state comes from the API, which reads the control
 * itself; this panel renders the states, the cost of an off item and the reason an item is unknown.
 *
 * The item copy (title, cost, screen) is the compliance module's; the chrome and the state labels
 * are this panel's own keys, so an Arabic page says "متوقف" where the state is off.
 */
import { useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { ShieldCheck } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'

interface ChecklistRow {
  item: string
  title: string
  state: 'on' | 'off' | 'partial' | 'unknown' | 'unavailable'
  cost: string
  action: string
  detail: string
  screen: string
}

interface Snapshot {
  filename: string
  body: string
  attestation: false
  dated: string
}

interface ComplianceBody {
  rows: ChecklistRow[]
  statement: string
  noScoreNote: string
  score: null
  readAt: string
  snapshot: Snapshot
}

const TONES: Record<ChecklistRow['state'], 'success' | 'warning' | 'neutral'> = {
  on: 'success',
  off: 'warning',
  partial: 'warning',
  unknown: 'neutral',
  unavailable: 'neutral',
}

export function ComplianceChecklistPanel({ locale = 'en' }: { locale?: string }) {
  const { t } = createTranslator(locale)
  const [body, setBody] = useState<ComplianceBody | null>(null)
  const [failed, setFailed] = useState(false)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)

  useEffect(() => {
    apiGet<{ workspaces?: { id: string }[] }>('/api/workspaces')
      .then((res) => setWorkspaceId(res.workspaces?.[0]?.id ?? null))
      .catch(() => setFailed(true))
  }, [])

  useEffect(() => {
    if (!workspaceId) return
    apiGet<ComplianceBody>(`/api/admin/compliance?workspaceId=${encodeURIComponent(workspaceId)}`)
      .then(setBody)
      .catch(() => setFailed(true))
  }, [workspaceId])

  function downloadSnapshot(snapshot: Snapshot) {
    const blob = new Blob([snapshot.body], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = snapshot.filename
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PageHeader
        title={t('compliance.title')}
        subtitle={t('compliance.subtitle')}
        icon={<ShieldCheck className="h-5 w-5" />}
        actions={
          body ? (
            <Button onClick={() => downloadSnapshot(body.snapshot)}>
              {t('compliance.export.action')}
            </Button>
          ) : null
        }
      />

      {failed ? (
        <EmptyState title={t('compliance.error.title')}>{t('compliance.error.body')}</EmptyState>
      ) : !body ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : (
        <>
          <Callout tone="neutral" title={t('compliance.statement.title')}>
            {body.statement}
          </Callout>

          <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
            <ul className="flex flex-col gap-4">
              {body.rows.map((row) => (
                <li
                  key={row.item}
                  className="rounded-xl border border-neutral-200 dark:border-(--hub-border) px-4 py-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                      {row.title}
                    </p>
                    <Badge tone={TONES[row.state]}>{t(`compliance.state.${row.state}`)}</Badge>
                  </div>
                  {row.detail ? <p className="mt-1 text-sm text-secondary">{row.detail}</p> : null}
                  {row.state === 'off' || row.state === 'partial' ? (
                    <p className="mt-2 text-sm text-tertiary">
                      <span className="font-medium">{t('compliance.cost.label')}</span> {row.cost}
                    </p>
                  ) : null}
                  <a
                    className="mt-2 inline-block text-sm text-primary underline"
                    href={row.screen}
                  >
                    {t('compliance.open')}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-faint">{body.noScoreNote}</p>
          </section>

          <p className="text-xs text-faint">{t('compliance.export.hint')}</p>
          <p className="text-xs text-faint">{t('compliance.readAt', { at: body.readAt })}</p>
        </>
      )}
    </div>
  )
}
