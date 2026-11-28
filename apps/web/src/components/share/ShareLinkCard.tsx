'use client'

/**
 * A share link with a copy button and a plain-language note about who can
 * join. Links carry the token in the fragment, so the token never reaches a
 * server log; the note says that in words people can act on.
 */
import { useState } from 'react'
import { Badge, Button, Callout, TextField } from '@/ui'
import { copyToClipboard } from '@/lib/share-links'
import type { ChannelVisibilityView } from './types'

export function ShareLinkCard({
  title,
  link,
  visibility,
  inviteLabel,
}: {
  title: string
  link: string | null
  visibility: ChannelVisibilityView
  inviteLabel?: string
}) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    if (!link) return
    const ok = await copyToClipboard(link)
    setCopied(ok)
  }

  if (!link) {
    return (
      <Callout tone="warning">
        Share links need the web app. This window has no web address to point a link at.
      </Callout>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={visibility === 'invite' ? 'accent' : 'neutral'}>
          {visibility === 'invite' ? 'Invite only' : 'Anyone with the link'}
        </Badge>
        {inviteLabel && <span className="text-xs text-tertiary">{inviteLabel}</span>}
      </div>
      <TextField
        label={`Link to "${title}"`}
        value={link}
        readOnly
        onFocus={(e) => e.target.select()}
      />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void copy()}>{copied ? 'Copied' : 'Copy link'}</Button>
        <Button variant="secondary" onClick={() => window.open(link, '_blank', 'noopener')}>
          Preview what they see
        </Button>
      </div>
      <p className="text-xs text-tertiary">
        {visibility === 'invite'
          ? 'Only people with an invite link can join. Revoke a link here at any time and it stops working on this hub.'
          : 'Anyone who has this link can join and will receive your future updates. Their notes and progress stay theirs.'}
      </p>
    </div>
  )
}
