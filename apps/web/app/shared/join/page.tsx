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

function JoinPageInner() {
  const params = useSearchParams()
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    // the query is the trigger: a new navigation re-reads the hash
    void params
    const hash = window.location.hash.replace(/^#/, '')
    const fromFragment = new URLSearchParams(hash).get('t')
    setToken((fromFragment ?? '').trim() || null)
  }, [params])

  const channelId = (params.get('c') ?? '').trim()
  const host = (params.get('h') ?? '').trim() || null

  return (
    <div className="space-y-4">
      <PageHeader
        title="Join a shared channel"
        subtitle="Preview what you would get, then join. Nothing is copied until you press Join."
      />
      {channelId === '' ? (
        <Panel title="This link is incomplete">
          <Callout tone="warning">
            The link is missing its channel id. Ask the person who shared it for a fresh link.
          </Callout>
          <p className="text-sm">
            <Link className="underline" href="/shared">
              Back to Shared Materials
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
