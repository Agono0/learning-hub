'use client'

/**
 * Shared Materials page. The guided flows (share a deck, join from a link,
 * review updates) are the default; raw manifest JSON lives under Advanced.
 */
import Link from 'next/link'
import { PageHeader } from '@/ui'
import { ChannelUpdatesBanner } from '@/components/ChannelUpdatesBanner'
import { ShareChannelsPanel } from '@/components/ShareChannelsPanel'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function SharedChannelsPage() {
  const { t, dir } = useAppTranslator()
  return (
    <div className="space-y-4" dir={dir}>
      <PageHeader
        title={t('sharedChannels.title')}
        subtitle={t('sharedChannels.subtitle')}
      />
      <p className="text-sm">
        <Link className="underline" href="/share/plan">
          {t('sharedChannels.planLink')}
        </Link>
      </p>
      <ChannelUpdatesBanner />
      <ShareChannelsPanel />
    </div>
  )
}
