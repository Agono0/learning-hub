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
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'wrong' | 'expired' | 'missing'>(
    'idle',
  )

  const accept = async () => {
    setState('busy')
    try {
      await apiSend('/api/share/plan/invite/accept', 'POST', { inviteId })
      setState('done')
    } catch (err) {
      if (err instanceof HubApiError && err.status === 403) setState('wrong')
      else if (err instanceof HubApiError && err.status === 404) setState('missing')
      else setState('expired')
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
        ) : state === 'expired' ? (
          <Callout tone="warning">{t('planShare.accept.expired')}</Callout>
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
