'use client'

/**
 * A shared study plan, opened by its link (19.14). The token is the only credential a link share has.
 *
 * Every refusal from the route is the same 404, so this page has one withdrawn/unknown line and does
 * not tell a reader which of the reasons it was (PLN-230 rule 7). Copy is offered only when the owner
 * turned it on and the share is not a countdown.
 */
import React, { Suspense, useCallback, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'

import {
  SharedPlanPanel,
  type SharedPayloadView,
} from '@/components/plan-sharing/SharedPlanPanel'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'

function SharedPlan() {
  const params = useParams<{ token: string }>()
  const search = useSearchParams()
  const lang = search.get('lang') === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const token = params.token
  const [payload, setPayload] = useState<SharedPayloadView | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'gone'>('loading')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    try {
      const body = await apiGet<{ payload: SharedPayloadView }>(`/api/shared/plan/${token}`, {
        tz: String(new Date().getTimezoneOffset()),
      })
      setPayload(body.payload)
      setState('ready')
    } catch {
      setState('gone')
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const copy = async () => {
    setBusy(true)
    try {
      await apiSend(`/api/shared/plan/${token}/copy`, 'POST', { confirmReplace: true })
      setCopied(true)
    } catch {
      setState('gone')
    }
    setBusy(false)
  }

  if (state === 'loading') return <p className="p-6">{t.t('planShare.loading')}</p>
  if (state === 'gone' || !payload) return <p className="p-6">{t.t('planShare.view.gone')}</p>

  return (
    <SharedPlanPanel
      payload={payload}
      copied={copied}
      busy={busy}
      lang={lang}
      onCopy={() => void copy()}
      t={t}
    />
  )
}

export default function SharedPlanPage() {
  return (
    <Suspense fallback={null}>
      <SharedPlan />
    </Suspense>
  )
}
