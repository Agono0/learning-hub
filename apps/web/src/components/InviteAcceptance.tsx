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
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l5d-invites'
import '@/ui/lane-catalogs/subsets/src-components--s6e-workspace-rules'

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
  /** TOU-001: the owner's terms, shown in full once the server says this workspace has them. */
  const [terms, setTerms] = useState<{ version: number; text: string } | null>(null)
  const [agreed, setAgreed] = useState(false)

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
        acceptTerms: agreed,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      })
      setView((v) => (v ? { ...v, state: 'accepted' } : v))
      // The first screen inside the workspace (COL-151): the token the person holds is its credential.
      router.push(`/shared/welcome?token=${encodeURIComponent(token)}`)
    } catch (error) {
      const detail =
        error instanceof HubApiError
          ? (error.detail as { terms?: { version: number; text: string } } | undefined)
          : undefined
      if (error instanceof HubApiError && error.code === 'terms_required' && detail?.terms) {
        setTerms(detail.terms)
        return
      }
      throw error
    } finally {
      setBusy(false)
    }
  }, [token, agreed, router])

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
          {terms ? (
            <div className="my-3 space-y-2">
              <h2>{t('s6e.invite.terms.title')}</h2>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-sm" dir="auto">
                {terms.text}
              </pre>
              <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(event) => setAgreed(event.target.checked)}
                />
                {t('s6e.invite.terms.agree')}
              </label>
              <p className="text-xs">{t('s6e.invite.terms.decline')}</p>
            </div>
          ) : null}
          <Button onClick={accept} disabled={busy || (terms !== null && !agreed)}>
            {t('invite.acceptable.action')}
          </Button>
        </section>
      )}
      {view.state === 'expired' && (
        <section data-testid="invite-state-expired">
          <h1>{t('invite.expired.title')}</h1>
          <p>{t('invite.expired.body', params)}</p>
          <Button onClick={() => router.push('/')}>{t('invite.expired.action')}</Button>
        </section>
      )}
      {view.state === 'revoked' && (
        <section data-testid="invite-state-revoked">
          <h1>{t('invite.revoked.title')}</h1>
          <p>{t('invite.revoked.body', params)}</p>
          <Button onClick={() => router.push('/')}>{t('invite.revoked.action')}</Button>
        </section>
      )}
      {view.state === 'accepted' && (
        <section data-testid="invite-state-accepted">
          <h1>{t('invite.accepted.title')}</h1>
          <Button onClick={() => router.push('/')}>{t('invite.accepted.action', params)}</Button>
        </section>
      )}
    </MotionSurface>
  )
}
