'use client'

/**
 * The invite link screen (PRM-021): one of four states - acceptable,
 * expired, revoked, already accepted - each a card with one primary action,
 * and none of them shows page content before acceptance. Accepting is
 * idempotent, so a second visit lands on the accepted card (rule 5).
 */
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Callout } from '@/ui'
import { MotionSurface } from '@/motion/MotionSurface'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

interface LinkView {
  state: 'acceptable' | 'expired' | 'revoked' | 'accepted'
  workspaceName: string
  role: string
  inviterName: string
  email: string
  expiresAt: string
}

export function InviteAcceptance({ token }: { token: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const router = useRouter()
  const [view, setView] = useState<LinkView | null>(null)
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    apiGet<LinkView>(`/api/invites/${encodeURIComponent(token)}`)
      .then((v) => {
        if (live) setView(v)
      })
      .catch(() => {
        if (live) setInvalid(true)
      })
    return () => {
      live = false
    }
  }, [token])

  const accept = useCallback(async () => {
    setBusy(true)
    try {
      await apiSend('/api/invites/accept', 'POST', {
        token,
        signedInEmail: null,
        acceptedBy: 'self',
      })
      setView((v) => (v ? { ...v, state: 'accepted' } : v))
      // The first screen inside the workspace (COL-151): the token the person holds is its credential.
      router.push(`/shared/welcome?token=${encodeURIComponent(token)}`)
    } finally {
      setBusy(false)
    }
  }, [token, router])

  if (invalid) {
    return (
      <MotionSurface id="invite.accept" as="main" className="mx-auto max-w-md p-6">
        <Callout tone="danger">{t('invite.invalid.title')}</Callout>
      </MotionSurface>
    )
  }
  if (!view) return null

  const params = {
    inviter: view.inviterName,
    workspace: view.workspaceName,
    role: view.role,
    email: view.email,
  }
  return (
    <MotionSurface id="invite.accept" as="main" className="mx-auto max-w-md p-6">
      {view.state === 'acceptable' && (
        <section data-testid="invite-state-acceptable">
          <h1>{t('invite.acceptable.title', params)}</h1>
          <p>{t('invite.acceptable.body', params)}</p>
          <Button onClick={accept} disabled={busy}>
            {t('invite.acceptable.action')}
          </Button>
        </section>
      )}
      {view.state === 'expired' && (
        <section data-testid="invite-state-expired">
          <h1>{t('invite.expired.title')}</h1>
          <p>{t('invite.expired.body', params)}</p>
          <Button>{t('invite.expired.action')}</Button>
        </section>
      )}
      {view.state === 'revoked' && (
        <section data-testid="invite-state-revoked">
          <h1>{t('invite.revoked.title')}</h1>
          <p>{t('invite.revoked.body', params)}</p>
          <Button>{t('invite.revoked.action')}</Button>
        </section>
      )}
      {view.state === 'accepted' && (
        <section data-testid="invite-state-accepted">
          <h1>{t('invite.accepted.title')}</h1>
          <Button>{t('invite.accepted.action', params)}</Button>
        </section>
      )}
    </MotionSurface>
  )
}
