'use client'

/**
 * Theme collections (?lang=): what exists, in the order each owner set, and one install action per
 * theme. There is no "install all": a collection promises an order, not a bundle.
 *
 * Creating is not on this page yet, and that is stated rather than offered as a form that would not
 * save: the create route exists and is tested, the page that submits it is the next thing here.
 */
import React, { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { CollectionPanel, type CollectionRowView } from '@/components/themes/CollectionPanel'
import { apiGet, apiSend } from '@/lib/transport'

function Collections() {
  const search = useSearchParams()
  const lang = search.get('lang') === 'ar' ? 'ar' : 'en'
  const t = createTranslator(lang)
  const [collections, setCollections] = useState<CollectionRowView[]>([])
  const [status, setStatus] = useState<'loading' | 'ready'>('loading')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const body = await apiGet<{ collections: CollectionRowView[] }>('/api/themes/collections')
      setCollections(body.collections)
    } finally {
      setStatus('ready')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const install = async (collectionId: string, themeId: string) => {
    setBusy(true)
    setNotice(null)
    try {
      await apiSend(`/api/themes/collections/${collectionId}/install`, { themeId })
      setNotice(t.t('l9.collections.installed'))
      await load()
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">{t.t('l9.collections.title')}</h1>
      {status === 'loading' ? (
        <p className="mt-4">{t.t('l9.collections.loading')}</p>
      ) : (
        <>
          {notice ? (
            <p className="mt-4 text-sm" role="status">
              {notice}
            </p>
          ) : null}
          <CollectionPanel
            collections={collections}
            busy={busy}
            onInstall={(collectionId, themeId) => void install(collectionId, themeId)}
            t={t}
          />
        </>
      )}
    </main>
  )
}

export default function CollectionsPage() {
  return (
    <Suspense fallback={null}>
      <Collections />
    </Suspense>
  )
}
