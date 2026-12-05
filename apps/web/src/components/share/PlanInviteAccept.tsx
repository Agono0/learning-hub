'use client'

/**
 * The invite screen for a plan share (PLN-231 rule 5): the named person accepts, and nothing is
 * granted before that. The handle is read from the signed-in account on the server, so this screen
 * only carries the invite id; a wrong account is refused there and shown here as its own state.
 */
import React, { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button, Callout, Panel } from '@/ui'
import { HubApiError, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'

export function PlanInviteAccept() {
  const inviteId = useSearchParams().get('invite') ?? ''
  const { t, dir } = useAppTranslator()
  const [state, setState] = useState<
    'idle' | 'busy' | 'done' | 'wrong' | 'notPending' | 'failed' | 'missing'
  >('idle')

  const accept = async () => {
    setState('busy')
    try {
      await apiSend('/api/share/plan/invite/accept', 'POST', { inviteId })
      setState('done')
    } catch (err) {
      // The route names the refusal in the error code (share/plan/invite/accept/route.ts:19-24); the
      // status only separates 403, 404 and everything else, so mapping by status alone told a
      // signed-out caller, an invite that was withdrawn or already accepted, a malformed request and
      // a server error the same thing: that the invite had expired. The code decides; the status is
      // the fallback for a route that sends none.
      const code = err instanceof HubApiError ? (err.code ?? '') : ''
      const status = err instanceof HubApiError ? err.status : 0
      if (code === 'wrong-account' || (code === '' && status === 403)) setState('wrong')
      else if (code === 'not-found' || (code === '' && status === 404)) setState('missing')
      else if (code === 'not-pending') setState('notPending')
      else setState('failed')
    }
  }

  if (inviteId === '' || state === 'missing') {
    return (
      <div dir={dir} className="mx-auto max-w-md p-4">
        <Callout tone="warning">{t('planShare.accept.notFound')}</Callout>
      </div>
    )
  }

  return (
    <div dir={dir} className="mx-auto max-w-md p-4">
      <Panel title={t('planShare.accept.title')}>
        {state === 'done' ? (
          <Callout tone="success">{t('planShare.accept.done')}</Callout>
        ) : state === 'wrong' ? (
          <Callout tone="danger">{t('planShare.accept.wrongAccount')}</Callout>
        ) : state === 'notPending' ? (
          <Callout tone="warning">{t('planShare.accept.notPending')}</Callout>
        ) : state === 'failed' ? (
          <>
            <Callout tone="danger">{t('planShare.accept.failed')}</Callout>
            <Button onClick={() => void accept()} className="mt-2">
              {t('planShare.accept.action')}
            </Button>
          </>
        ) : (
          <>
            <p className="text-sm">{t('planShare.accept.body')}</p>
            <Button onClick={() => void accept()} loading={state === 'busy'}>
              {t('planShare.accept.action')}
            </Button>
          </>
        )}
      </Panel>
    </div>
  )
}
