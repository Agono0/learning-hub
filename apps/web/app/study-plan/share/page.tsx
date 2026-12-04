'use client'

/**
 * Sharing a study plan (19.14): the screen that makes a link, names people, and withdraws.
 *
 * A link is shown once, right after it is made, and the page says so: only the token's hash is
 * stored, so the screen cannot show it again later. The list is what the owner may know: when a
 * share was made, whether it is active, who accepted, and nothing about who looked (PLN-237).
 */
import React, { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

import {
  PlanSharesPanel,
  type InviteRowView,
  type ShareRowView,
} from '@/components/plan-sharing/PlanSharesPanel'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'

function PlanShareScreen() {
  const search = useSearchParams()
  const lang = search.get('lang') === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const [shares, setShares] = useState<ShareRowView[]>([])
  const [invites, setInvites] = useState<InviteRowView[]>([])
  const [tokenOnce, setTokenOnce] = useState<{ token: string; shareId: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [state, setState] = useState<'loading' | 'ready' | 'noPlan' | 'error'>('loading')

  const load = useCallback(async () => {
    try {
      const body = await apiGet<{ shares: ShareRowView[]; invites: InviteRowView[] }>(
        '/api/study-plan/shares',
      )
      setShares(body.shares)
      setInvites(body.invites)
      setState('ready')
    } catch (error) {
      const code = (error as { code?: string }).code
      setState(code === 'no-study-plan' ? 'noPlan' : 'error')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const create = async (input: Parameters<typeof apiSend>[1] extends never ? never : {
    visibility: 'link' | 'invite'
    mode: 'plan' | 'countdown'
    includeExamDate: boolean
    includeTargets: boolean
    allowCopy: boolean
  }) => {
    setBusy(true)
    try {
      const body = await apiSend<{ token: string; share: { id: string } }>(
        '/api/study-plan/shares',
        'POST',
        input,
      )
      setTokenOnce({ token: body.token, shareId: body.share.id })
      await load()
    } catch {
      setState('error')
    }
    setBusy(false)
  }

  const withdraw = async (shareId: string) => {
    setBusy(true)
    try {
      await apiSend(`/api/study-plan/shares/${shareId}`, 'DELETE')
      await load()
    } catch {
      setState('error')
    }
    setBusy(false)
  }

  const invite = async (shareId: string, handle: string) => {
    setBusy(true)
    try {
      await apiSend(`/api/study-plan/shares/${shareId}/invites`, 'POST', {
        handle,
        confirmedResolvedName: true,
      })
      await load()
    } catch {
      setState('error')
    }
    setBusy(false)
  }

  const copyLink = (path: string) => {
    void navigator.clipboard?.writeText(`${window.location.origin}${path}`)
  }

  if (state === 'loading') return <p className="p-6">{t.t('planShare.loading')}</p>
  if (state === 'noPlan') return <p className="p-6">{t.t('planShare.noPlan')}</p>
  if (state === 'error') return <p className="p-6">{t.t('planShare.error')}</p>

  return (
    <PlanSharesPanel
      shares={shares}
      invites={invites}
      tokenOnce={tokenOnce}
      busy={busy}
      lang={lang}
      onCreate={(input) => void create(input)}
      onWithdraw={(id) => void withdraw(id)}
      onInvite={(id, handle) => void invite(id, handle)}
      onCopyLink={copyLink}
      t={t}
    />
  )
}

export default function PlanSharePage() {
  return (
    <Suspense fallback={null}>
      <PlanShareScreen />
    </Suspense>
  )
}
