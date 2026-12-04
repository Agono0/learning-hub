'use client'

/**
 * Shared Materials page. The guided flows (share a deck, join from a link,
 * review updates) are the default; raw manifest JSON lives under Advanced.
 */
import Link from 'next/link'
import { PageHeader } from '@/ui'
import { ChannelUpdatesBanner } from '@/components/ChannelUpdatesBanner'
import { ShareChannelsPanel } from '@/components/ShareChannelsPanel'

export default function SharedChannelsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Shared Materials"
        subtitle="Share a deck with a link. When you publish an update, everyone following it merges the change without losing their own notes, progress or scheduling."
      />
      <p className="text-sm">
        <Link className="underline" href="/share/plan">
          Share a study plan with one link
        </Link>
      </p>
      <ChannelUpdatesBanner />
      <ShareChannelsPanel />
    </div>
  )
}
