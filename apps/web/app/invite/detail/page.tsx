'use client'

/**
 * /invite/detail?token=<token> - the invite link screen (PRM-021).
 *
 * The token is a query parameter, not a [token] segment: the native apps ship a STATIC export
 * (next.config.ts, LEARNING_HUB_TARGET=tauri), and a static export cannot pre-render a segment
 * whose value only exists at runtime. Same convention as /shared/detail?channelId= (see
 * src/lib/use-id-param.ts). The old /invite/<token> shape still lands here on the web target:
 * next.config.ts redirects it.
 *
 * An invite link with no token is not a dead end: the reader asks for the empty token, the API
 * answers 404, and the screen shows the "this link is not valid" card.
 */
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { InviteAcceptance } from '@/components/InviteAcceptance'

function InviteDetail() {
  const token = useSearchParams().get('token') ?? ''
  return <InviteAcceptance token={token} />
}

export default function InviteDetailPage() {
  return (
    <Suspense fallback={null}>
      <InviteDetail />
    </Suspense>
  )
}
