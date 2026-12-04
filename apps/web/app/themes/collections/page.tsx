'use client'

/**
 * Theme collections (?lang=): what exists, in the order each owner set, one install action per theme,
 * and the form that makes a collection. There is no "install all": a collection promises an order, not
 * a bundle.
 *
 * The form sends what the create route takes (`title`, `ownerKind`, `items`), so the rules that refuse
 * too few items, a price or a nested collection answer the same way here as they do to any caller.
 */
import React, { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

import { CollectionPanel, type CollectionRowView } from '@/components/themes/CollectionPanel'
import { apiGet, apiSend } from '@/lib/transport'
import { buildCollectionBody, type OwnerKind } from '@/lib/collection-draft'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../themes-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

function Collections() {
  const search = useSearchParams()
  const lang = search.get('lang') === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const [collections, setCollections] = useState<CollectionRowView[]>([])
  const [status, setStatus] = useState<'loading' | 'ready'>('loading')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [ownerKind, setOwnerKind] = useState<OwnerKind>('user')
  const [themeIds, setThemeIds] = useState('')
  const [creating, setCreating] = useState(false)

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
      await apiSend(`/api/themes/collections/${collectionId}/install`, 'POST', { themeId })
      setNotice(t.t('l9.collections.installed'))
      await load()
    } finally {
      setBusy(false)
    }
  }

  const draft = buildCollectionBody({ title, ownerKind, themeIds })

  const create = async (event: React.FormEvent) => {
    event.preventDefault()
    if (draft === null) return
    setCreating(true)
    setNotice(null)
    try {
      await apiSend('/api/themes/collections', 'POST', draft)
      setNotice(t.t('l9.collections.create.created'))
      setTitle('')
      setThemeIds('')
      await load()
    } catch (error) {
      setNotice(
        t.t('l9.collections.create.refused', {
          reason: writeFailureText(error, 'that change'),
        }),
      )
    } finally {
      setCreating(false)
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
          <form
            className="mt-6 space-y-3 rounded border p-4"
            onSubmit={(event) => void create(event)}
          >
            <h2 className="text-lg font-medium">{t.t('l9.collections.create.title')}</h2>
            <label className="block text-sm">
              {t.t('l9.collections.create.name')}
              <input
                className="mt-1 w-full rounded border p-2"
                maxLength={80}
                onChange={(event) => setTitle(event.target.value)}
                value={title}
              />
            </label>
            <label className="block text-sm">
              {t.t('l9.collections.create.owner')}
              <select
                className="mt-1 w-full rounded border p-2"
                onChange={(event) => setOwnerKind(event.target.value === 'team' ? 'team' : 'user')}
                value={ownerKind}
              >
                <option value="user">{t.t('l9.collections.create.owner.user')}</option>
                <option value="team">{t.t('l9.collections.create.owner.team')}</option>
              </select>
            </label>
            <label className="block text-sm">
              {t.t('l9.collections.create.themes')}
              <textarea
                className="mt-1 w-full rounded border p-2 font-mono text-xs"
                onChange={(event) => setThemeIds(event.target.value)}
                rows={4}
                value={themeIds}
              />
            </label>
            <button
              className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
              disabled={draft === null || creating}
              type="submit"
            >
              {t.t('l9.collections.create.submit')}
            </button>
          </form>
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
