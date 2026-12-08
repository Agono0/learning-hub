'use client'

/**
 * Every state of a shared course link (spec 20 LMS-147): loading, the course, and the four ways a link
 * can fail to open. The page owns the fetch; this owns the words, so each state can be rendered and
 * checked without a network.
 *
 * A failure here is the first thing a person sees of the product when a link is stale, so every state
 * says what happened, keeps the enrolment reassurance where it is true, and offers a way on rather than
 * leaving the reader on a sentence.
 */
import React from 'react'
import Link from 'next/link'

import { Button, Callout, EmptyState, LoadingStatus, Skeleton } from '@/ui'
import {
  SharedCoursePanel,
  type SharedCourseAccess,
  type SharedCoursePreview,
} from './SharedCoursePanel'
import type { SharedCourseState } from './shared-course-screen'

import type { Translator } from '@learning-hub/core/i18n'

export interface SharedCourseScreenProps {
  state: SharedCourseState
  preview: SharedCoursePreview | null
  access: SharedCourseAccess | null
  busy: boolean
  enrolled: boolean
  /** The course takes enrolments by approval: the request is in and waits. */
  requested: boolean
  /** The enrol POST was refused. The link still opens, so the course stays on screen. */
  enrolFailed: boolean
  onEnrol: () => void
  onRetry: () => void
  t: Translator
}

export function SharedCourseScreen({
  state,
  preview,
  access,
  busy,
  enrolled,
  requested,
  enrolFailed,
  onEnrol,
  onRetry,
  t,
}: SharedCourseScreenProps) {
  const browse = (
    <Link className="btn" href="/courses">
      {t.t('l9.shared.browse')}
    </Link>
  )

  if (state === 'loading') {
    return (
      <div className="mx-auto max-w-2xl space-y-3 p-6">
        <LoadingStatus label={t.t('l9.shared.loading')} />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (state === 'incomplete') {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <EmptyState
          title={t.t('l9.shared.missing')}
          description={t.t('l9.shared.incomplete')}
          action={browse}
        />
      </div>
    )
  }

  if (state === 'notfound') {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <EmptyState
          title={t.t('l9.shared.missing')}
          description={t.t('l9.shared.notFoundBody')}
          action={browse}
        />
      </div>
    )
  }

  if (state === 'invite') {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-6">
        <Callout tone="warning" title={t.t('l9.shared.needsInvite')}>
          {t.t('l9.shared.inviteBody')}
        </Callout>
        {browse}
      </div>
    )
  }

  if (state === 'failed' || !preview || !access) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <Callout tone="danger" title={t.t('l9.shared.readFailed')}>
          <div className="flex flex-wrap items-center gap-2">
            <span>{t.t('l9.shared.readFailedBody')}</span>
            <Button type="button" variant="secondary" onClick={onRetry}>
              {t.t('l9.shared.tryAgain')}
            </Button>
          </div>
        </Callout>
      </div>
    )
  }

  return (
    <div>
      <SharedCoursePanel
        preview={preview}
        access={access}
        busy={busy}
        enrolled={enrolled}
        requested={requested}
        onEnrol={onEnrol}
        t={t}
      />
      {enrolFailed ? (
        <div className="mx-auto max-w-2xl px-6 pb-6">
          <Callout tone="warning" title={t.t('l9.shared.enrolFailed')}>
            {t.t('l9.shared.enrolFailedBody')}
          </Callout>
        </div>
      ) : null}
      {requested ? (
        <div className="mx-auto max-w-2xl px-6 pb-6">
          <Callout title={t.t('l9.shared.requested')}>{t.t('l9.shared.requestedBody')}</Callout>
        </div>
      ) : null}
    </div>
  )
}
