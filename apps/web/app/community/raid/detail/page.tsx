'use client'

/**
 * Route: /community/raid/detail?id=<raidId>. The id is a query parameter, not an [id] segment,
 * because the native apps ship a STATIC export that cannot pre-render a value created at runtime
 * (src/lib/use-id-param.ts); next.config.ts redirects the old /community/raid/<id>.
 *
 * One raid (?lang=): reads it, reads its result when there is one, and hands both to RaidPanel. The
 * page owns the fetching and the panel owns the markup, so the markup can be rendered in a test.
 *
 * A raid that has not ended answers 404 not_ended for its result. That is the state, not a failure, so
 * the page carries no result and the panel shows the target bar instead.
 */
import React, { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

import {
  RaidPanel,
  type RaidRefusal,
  type RaidResultView,
  type RaidView,
} from '@/components/community/RaidPanel'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../community-lane-catalogs'

function Raid() {
  const search = useSearchParams()
  const lang = search.get('lang') === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const id = search.get('id') ?? ''

  const [raid, setRaid] = useState<RaidView | null>(null)
  const [result, setResult] = useState<RaidResultView | null>(null)
  // No id in the link is its own state: the page used to ask `/api/raids/` - the collection, with a
  // trailing slash - and the collection route exports POST only, so the answer was a 405 and the
  // reader was told the raid was missing (#2946).
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'no-id'>(
    id ? 'loading' : 'no-id',
  )
  const [busy, setBusy] = useState(false)
  const [refusal, setRefusal] = useState<RaidRefusal | null>(null)

  const load = useCallback(async () => {
    if (!id) {
      setStatus('no-id')
      return
    }
    try {
      setRaid(await apiGet<RaidView>(`/api/raids/${id}`))
      setResult(await apiGet<RaidResultView>(`/api/raids/${id}/result`).catch(() => null))
      setStatus('ready')
    } catch {
      setStatus('missing')
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const act = async (action: 'join' | 'leave') => {
    setBusy(true)
    setRefusal(null)
    try {
      // Two literal paths, not one template: the transport scan resolves a call to a registered route,
      // and a method was missing here, so the request would have thrown before it was sent.
      await apiSend(
        action === 'join' ? `/api/raids/${id}/join` : `/api/raids/${id}/leave`,
        'POST',
        {},
      )
    } catch (error) {
      // The route names the reason in the body; the page shows that rather than a generic failure.
      const body = (error as { body?: { error?: string } }).body
      setRefusal((body?.error as RaidRefusal) ?? 'other')
    }
    await load()
    setBusy(false)
  }

  if (status !== 'ready' || !raid) {
    return (
      <div role="status" className="mx-auto flex max-w-3xl flex-col gap-2 p-6">
        <h1 className="text-xl font-semibold">{t.t('l9.raid.title')}</h1>
        <p className="text-sm">
          {t.t(
            status === 'loading'
              ? 'l9.raid.loading'
              : status === 'no-id'
                ? 'l9.raid.noId'
                : 'l9.raid.missing',
          )}
        </p>
      </div>
    )
  }

  return (
    <RaidPanel
      raid={raid}
      result={result}
      refusal={refusal}
      busy={busy}
      onJoin={() => void act('join')}
      onLeave={() => void act('leave')}
      t={t}
    />
  )
}

export default function RaidPage() {
  return (
    <Suspense fallback={null}>
      <Raid />
    </Suspense>
  )
}
