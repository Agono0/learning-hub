'use client'

/**
 * The tax-exemption claims on the billing screen (TXE-001, spec 15.45).
 *
 * The route has been there with nothing painting it: a workspace could file a claim through
 * `/api/billing/tax-exemption` and no screen ever showed the claim or its state. This is that
 * screen, and it states the rule instead of implying a status:
 *
 * - A filed claim is pending and changes nothing about what invoices charge. Only a verified claim
 *   does, and from the next invoice. There is no verify or reject action here on purpose: the
 *   outcome comes from the billing provider or the manual review path (`recordTaxExemptionOutcome`),
 *   so a button for it would be a decision this tree cannot make.
 * - The section is the owner's. The route answers `billing.tax_exemption.owner_only` to anyone else,
 *   so a member sees that reason rather than a form whose submit would fail.
 *
 * Every string is in the l20-billing lane, English and Arabic, and the layout is logical, so RTL
 * needs no separate branch.
 */
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ReceiptText } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, Panel, Skeleton, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components-billing--l20-billing'

interface Claim {
  id: string
  kind: string
  authorityId: string
  evidenceRef: string
  state: 'pending' | 'verified' | 'rejected'
  verifiedAt: string | null
  createdAt: string
}

interface ExemptionView {
  workspaceId: string
  claims: Claim[]
  pending: boolean
  chargedAs: { namesExemption: boolean; line: string }
}

const EMPTY = { kind: '', authorityId: '', evidenceRef: '' }

/** 403 is the route's owner-only refusal, and it is a sentence rather than a failure to retry. */
function isOwnerOnly(error: unknown): boolean {
  return (error as { status?: number } | null)?.status === 403
}

export function ExemptionsSection({ workspaceId }: { workspaceId?: string }) {
  const t = useAppTranslator()
  const [draft, setDraft] = useState(EMPTY)
  const [refusal, setRefusal] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['billing-tax-exemption', workspaceId ?? 'default'],
    queryFn: () => apiGet<ExemptionView>('/api/billing/tax-exemption', { workspaceId }),
    retry: false,
  })

  const file = useMutation({
    mutationFn: () =>
      apiSend<{ claim: Claim }>('/api/billing/tax-exemption', 'POST', {
        ...(workspaceId ? { workspaceId } : {}),
        ...draft,
      }),
    onSuccess: () => {
      setDraft(EMPTY)
      setRefusal(null)
      void query.refetch()
    },
    onError: (error: unknown) => setRefusal((error as Error).message),
  })

  if (query.isLoading) return <Skeleton className="h-24 w-full" />
  if (query.isError) {
    return (
      <Callout tone="danger" title={isOwnerOnly(query.error) ? t.t('billing.claims.owner-only') : t.t('billing.records.error')}>
        {isOwnerOnly(query.error) ? null : (
          <Button variant="secondary" onClick={() => void query.refetch()}>
            {t.t('semantic.retry')}
          </Button>
        )}
      </Callout>
    )
  }

  const view = query.data
  if (!view) return null

  return (
    <Panel title={t.t('billing.claims.title')} icon={<ReceiptText className="h-4 w-4" />}>
      <p className="text-xs text-tertiary">{t.t('billing.claims.pending-note')}</p>

      {view.claims.length === 0 ? (
        <p className="text-sm text-secondary">{t.t('billing.claims.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {view.claims.map((claim) => (
            <li key={claim.id} className="flex flex-wrap items-center gap-2 text-sm">
              <Badge tone={claim.state === 'verified' ? 'success' : claim.state === 'rejected' ? 'warning' : 'neutral'}>
                {t.t(`billing.records.exemption.${claim.state}`)}
              </Badge>
              <bdi dir="auto">{claim.kind}</bdi>
              <bdi dir="auto" className="text-tertiary">
                {claim.authorityId}
              </bdi>
              <span className="text-tertiary">{claim.createdAt.slice(0, 10)}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2 pt-2">
        <TextField
          label={t.t('billing.claims.kind')}
          value={draft.kind}
          onChange={(event) => setDraft({ ...draft, kind: event.target.value })}
        />
        <TextField
          label={t.t('billing.claims.authority')}
          value={draft.authorityId}
          onChange={(event) => setDraft({ ...draft, authorityId: event.target.value })}
        />
        <TextField
          label={t.t('billing.claims.evidence')}
          value={draft.evidenceRef}
          onChange={(event) => setDraft({ ...draft, evidenceRef: event.target.value })}
        />
        <Button disabled={file.isPending} onClick={() => file.mutate()}>
          {t.t('billing.claims.submit')}
        </Button>
      </div>

      {refusal !== null ? <Callout tone="danger">{refusal}</Callout> : null}
    </Panel>
  )
}
