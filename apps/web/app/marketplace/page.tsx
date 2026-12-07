'use client'

/**
 * Design marketplace (spec 07). Browse and item detail on one route: `/marketplace` is the grid,
 * `/marketplace?id=<listing>` is the item page, so back navigation keeps the grid state.
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Palette } from 'lucide-react'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, PageHeader } from '@/ui'
import { MarketplaceBrowse } from '@/components/marketplace/MarketplaceBrowse'
import { MarketplaceDetail } from '@/components/marketplace/MarketplaceDetail'
import { CacheControlsPanel } from '@/components/marketplace/CacheControlsPanel'
import { InstallQueuePanel } from '@/components/marketplace/InstallQueuePanel'
import { UpdateQueuePanel } from '@/components/marketplace/UpdateQueuePanel'
import { ReportQueuePanel } from '@/components/marketplace/ReportQueuePanel'
import { writeSessionStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'
import './marketplace-lane-catalogs'

/** The saved scroll offset, or 0 when the key is absent or session storage is blocked. */
function savedMarketScroll(): number {
  try {
    return Number(sessionStorage.getItem('lh.market.scroll') ?? 0)
  } catch {
    return 0
  }
}

export default function MarketplacePage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [id, setId] = useState<string | null>(null)

  useEffect(() => {
    const read = () => setId(new URLSearchParams(window.location.search).get('id'))
    read()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [])

  function open(next: string | null) {
    const url = next ? `/marketplace?id=${encodeURIComponent(next)}` : '/marketplace'
    window.history.pushState(null, '', url)
    setId(next)
    if (!next)
      requestAnimationFrame(() =>
        window.scrollTo({ top: savedMarketScroll() }),
      )
    else {
      writeSessionStorage('lh.market.scroll', String(window.scrollY))
      window.scrollTo({ top: 0 })
    }
  }

  return (
    <div dir={dir} className="space-y-5">
      <PageHeader
        icon={<Palette size={24} aria-hidden />}
        title={t('marketplace.title')}
        subtitle={t('marketplace.subtitle')}
        actions={
          <Link href="/design">
            <Button variant="secondary">{t('marketplace.openEditor')}</Button>
          </Link>
        }
      />
      {id ? (
        <MarketplaceDetail id={id} t={t} pageDir={dir} onBack={() => open(null)} />
      ) : (
        <MarketplaceBrowse t={t} onOpen={open} />
      )}
      <InstallQueuePanel lang={dir === 'rtl' ? 'ar' : 'en'} />
      <UpdateQueuePanel t={t} />
      <CacheControlsPanel lang={dir === 'rtl' ? 'ar' : 'en'} />
      <ReportQueuePanel t={t} />
    </div>
  )
}
