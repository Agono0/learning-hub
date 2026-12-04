'use client'

/**
 * Theme collections (spec 07 MKT-1400). Pure props, so the markup is rendered and checked in a test.
 *
 * The order shown is the order the owner set: nothing here sorts. Installing takes one theme at a time,
 * so each listed theme is its own action and there is no "install all", because a collection promises an
 * order and not a bundle.
 */
import React from 'react'
import './themes-lane-catalogs'

export interface CollectionRowView {
  id: string
  title: string
  description: string | null
  itemCount: number
  themeIds: string[]
  installs: number
}

export interface CollectionPanelProps {
  collections: CollectionRowView[]
  busy: boolean
  onInstall: (collectionId: string, themeId: string) => void
  t: { t: (key: string, vars?: Record<string, string>) => string }
}

export function CollectionPanel({ collections, busy, onInstall, t }: CollectionPanelProps) {
  if (collections.length === 0) {
    return (
      <p className="mt-6 text-sm opacity-70" role="status">
        {t.t('l9.collections.empty')}
      </p>
    )
  }
  return (
    <ul className="mt-6 space-y-6">
      {collections.map((collection) => (
        <li key={collection.id} className="rounded border p-4">
          <h2 className="font-medium">{collection.title}</h2>
          {collection.description ? (
            <p className="mt-1 text-sm opacity-80">{collection.description}</p>
          ) : null}
          <p className="mt-1 text-sm opacity-70">
            {t.t('l9.collections.count', {
              n: String(collection.itemCount),
              installs: String(collection.installs),
            })}
          </p>
          <ol className="mt-3 space-y-1">
            {collection.themeIds.map((themeId, index) => (
              <li key={themeId} className="flex items-center gap-3">
                <span className="text-xs opacity-60">{index + 1}.</span>
                <span className="font-mono text-xs">{themeId}</span>
                <button
                  type="button"
                  className="rounded border px-2 py-1 text-xs disabled:opacity-50"
                  onClick={() => onInstall(collection.id, themeId)}
                  disabled={busy}
                >
                  {t.t('l9.collections.install')}
                </button>
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ul>
  )
}
