'use client'

/**
 * Join page for a share link: /shared/join?v=2&c=<channel>&h=<host>#t=<token>.
 *
 * A query-parameter page, not a [channelId] segment, for the same reason as
 * /shared/detail: the native apps ship a static export that cannot pre-render
 * ids that only exist at runtime. The invite token arrives in the fragment,
 * which never leaves the browser until it is sent to the host as a header.
 */
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Callout, PageHeader, Panel } from '@/ui'
import { JoinFlow } from '@/components/share/JoinFlow'
import { useAppTranslator } from '@/lib/use-app-translator'
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_share_recipient_pages } from '@learning-hub/core/i18n/catalogs/lanes/share-recipient-pages-S52'

// This page's own words, in its module graph: the route is a query-parameter page with no
// surface manifest of its own, so without this the join copy would render as keys.
registerLaneCatalogs({ 'share-recipient-pages-S52': en_share_recipient_pages })

function JoinPageInner() {
  const { t } = useAppTranslator()
  const params = useSearchParams()
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '')
    const fromFragment = new URLSearchParams(hash).get('t')
    setToken((fromFragment ?? '').trim() || null)
  }, [params])

  const channelId = (params.get('c') ?? '').trim()
  const host = (params.get('h') ?? '').trim() || null

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('share.join.title')}
        subtitle={t('share.join.subtitle')}
      />
      {channelId === '' ? (
        <Panel title={t('share.join.incomplete.title')}>
          <Callout tone="warning">
            {t('share.join.incomplete.body')}
          </Callout>
          <p className="text-sm">
            <Link className="underline" href="/shared">
              {t('share.join.back')}
            </Link>
          </p>
        </Panel>
      ) : (
        <JoinFlow channelId={channelId} hostBaseUrl={host} inviteToken={token} />
      )}
    </div>
  )
}

export default function JoinPage() {
  return (
    <Suspense fallback={null}>
      <JoinPageInner />
    </Suspense>
  )
}
