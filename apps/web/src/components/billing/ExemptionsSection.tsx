'use client'

/**
 * Tax exemption (TXE-001 to TXE-003, spec 15.45).
 *
 * The organisation that does not owe the tax: the claim, its evidence and its outcome. The screen says
 * the one thing a person must not misread - a claim applies only after verification, and while it is
 * pending the invoices charge tax as usual. A verified claim applies from the next invoice and never
 * retroactively; the row keeps the outcome, never the reasoning.
 */
import { useCallback, useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { Badge, Button, Callout, EmptyState, Skeleton, TextField } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { useBillingWorkspace } from './useBillingWorkspace'

interface ClaimRow {
  id: string
  kind: string
  authorityId: string
  evidenceRef: string
  state: 'pending' | 'verified' | 'rejected'
  claimedOn: string
  decidedOn: string | null
  decidedVia: 'provider' | 'manual-review' | null
}

interface ExemptionsPayload {
  current: { state: string; kind: string | null; taxLine: string }
  claims: ClaimRow[]
}

export function ExemptionsSection({
  locale: fixedLocale,
  initial,
}: {
  locale?: string
  /** Fixed payload, so a behaviour test mounts the section with the props the page passes. */
  initial?: ExemptionsPayload
}) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = fixedLocale ?? stored
  const { t } = createTranslator(locale)
  const { workspaceId } = useBillingWorkspace()

  const [data, setData] = useState<ExemptionsPayload | null>(initial ?? null)
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [kind, setKind] = useState('')
  const [authorityId, setAuthorityId] = useState('')
  const [evidenceRef, setEvidenceRef] = useState('')

  const load = useCallback(() => {
    if (initial || !workspaceId) return
    apiGet<ExemptionsPayload>('/api/billing/exemptions', { workspaceId })
      .then((body) => {
        setData(body)
        setFailed(null)
      })
      .catch((err: Error) => setFailed(err.message))
  }, [workspaceId])

  useEffect(() => {
    load()
  }, [load, reloadKey])

  const act = useCallback(async (key: string, body: unknown, done: string) => {
    setBusy(key)
    setNotice(null)
    try {
      await apiSend('/api/billing/exemptions', 'POST', body)
      setNotice(done)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setNotice((err as Error).message)
    } finally {
      setBusy(null)
    }
  }, [])

  if (failed) {
    return (
      <section className="card p-4">
        <EmptyState title={t('billing.c5b.exemption.heading')}>
          {t('billing.c5b.error.load', { message: failed })}
        </EmptyState>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="card space-y-3 p-4">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-24 w-full" />
      </section>
    )
  }

  return (
    <section className="card space-y-3 p-4" aria-labelledby="billing-c5b-exemption">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="billing-c5b-exemption" className="text-lg font-semibold text-strong">
          {t('billing.c5b.exemption.heading')}
        </h2>
        <Badge tone={data.current.state === 'verified' ? 'success' : 'neutral'}>
          {data.current.state}
        </Badge>
      </div>
      <p className="text-sm text-secondary">{t('billing.c5b.exemption.body')}</p>
      {notice ? <Callout tone="accent">{notice}</Callout> : null}
      {data.current.taxLine ? (
        <p className="text-xs text-tertiary">
          {t('billing.c5b.exemption.taxLine', { line: data.current.taxLine })}
        </p>
      ) : null}

      {data.claims.length === 0 ? (
        <p className="text-xs text-tertiary">{t('billing.c5b.exemption.none')}</p>
      ) : (
        <ul className="space-y-2">
          {data.claims.map((claim) => (
            <li key={claim.id} className="rounded border border-subtle p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={claim.state === 'verified' ? 'success' : 'neutral'}>
                  {claim.state}
                </Badge>
                <span className="text-strong">{claim.kind}</span>
                <span className="text-xs text-tertiary">{claim.authorityId}</span>
              </div>
              <p className="mt-1 text-xs text-secondary">{claim.evidenceRef}</p>
              {claim.state === 'pending' ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button
                    disabled={busy !== null}
                    onClick={() =>
                      act(
                        `verify-${claim.id}`,
                        {
                          action: 'verify',
                          workspaceId,
                          claimId: claim.id,
                          verified: true,
                          via: 'manual-review',
                        },
                        t('billing.c5b.exemption.verified'),
                      )
                    }
                  >
                    {t('billing.c5b.exemption.verify')}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={busy !== null}
                    onClick={() =>
                      act(
                        `reject-${claim.id}`,
                        {
                          action: 'verify',
                          workspaceId,
                          claimId: claim.id,
                          verified: false,
                          via: 'manual-review',
                        },
                        t('billing.c5b.exemption.rejected'),
                      )
                    }
                  >
                    {t('billing.c5b.plan.requests.decline')}
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2 border-t border-subtle pt-3">
        <TextField
          label={t('billing.c5b.exemption.kind')}
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        />
        <TextField
          label={t('billing.c5b.exemption.authority')}
          value={authorityId}
          onChange={(e) => setAuthorityId(e.target.value)}
        />
        <TextField
          label={t('billing.c5b.exemption.evidence')}
          value={evidenceRef}
          onChange={(e) => setEvidenceRef(e.target.value)}
        />
        <Button
          disabled={
            busy !== null ||
            kind.trim() === '' ||
            authorityId.trim() === '' ||
            evidenceRef.trim() === ''
          }
          onClick={() =>
            act(
              'claim',
              { action: 'claim', workspaceId, kind, authorityId, evidenceRef },
              t('billing.c5b.exemption.claimed'),
            )
          }
        >
          {t('billing.c5b.exemption.claim')}
        </Button>
      </div>
    </section>
  )
}
