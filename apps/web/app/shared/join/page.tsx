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
import { parseJoinLink } from '@learning-hub/core/share-channels/recipient-pages'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/components/share/share-lane-catalogs'
import { JoinFlow } from '@/components/share/JoinFlow'

function JoinPageInner() {
  const params = useSearchParams()
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    setToken(parseJoinLink('', window.location.hash).token)
  }, [params])

  const { channelId, host } = parseJoinLink(params.toString(), '')

  return (
    <div className="space-y-4">
      <PageHeader title={t.t('sl52.join.title')} subtitle={t.t('sl52.join.subtitle')} />
      {channelId === '' ? (
        <Panel title={t.t('sl52.join.incompleteTitle')}>
          <Callout tone="warning">{t.t('sl52.join.incompleteBody')}</Callout>
          <p className="text-sm">
            <Link className="underline" href="/shared">
              {t.t('sl52.detail.back')}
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
