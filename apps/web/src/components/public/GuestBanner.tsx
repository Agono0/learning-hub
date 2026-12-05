'use client'
/**
 * The line a guest session says about itself (spec 16.46 PRO-002, rule 4).
 *
 * A reader who arrives from a link has no account, so the reading surface is read only and nothing
 * they read can be captured. Without this line they would wonder where the highlight button went,
 * and the promise would exist only in the code. Every sentence here is a rule the session enforces:
 * the two hours come from `GUEST_SESSION_MS`, capture comes from `guestCanCapture` and clearing on
 * exit from `guestClearsOnExit`, so the banner cannot promise something the session does not do.
 */
import React from 'react'
import { MotionSurface } from '@/motion'
import type { GuestView } from '@learning-hub/core/privacy/guest'
import './public-lane-catalogs'

export function GuestBanner({
  view,
  t,
}: {
  view: GuestView
  t: (key: string, values?: Record<string, string | number>) => string
}) {
  // A session that is over is not described by the line that starts one: the rules for starting
  // ("lasts two hours", "closing this tab") are not what a reader needs once it has ended, and the
  // ended surface is `GuestEndedNotice` below, which puts the reason before the button.
  if (view.state === 'expired') return null
  return (
    <MotionSurface id="public.guest-banner">
      <section
        role="status"
        aria-live="polite"
        data-guest-session={view.state}
        dir="auto"
        className="mx-auto mb-6 w-full max-w-2xl rounded-xl border border-neutral-300/70 bg-neutral-100 px-4 py-3 text-sm dark:border-neutral-700/70 dark:bg-neutral-900 print:hidden"
      >
        <p className="font-medium">{t(view.bannerKey)}</p>
        <ul className="mt-1 list-disc space-y-0.5 ps-5 opacity-80">
          <li>{t('privacy.guest.duration', { hours: view.hours })}</li>
          {view.canCapture ? null : <li>{t('privacy.guest.noCapture')}</li>}
          {view.clearsOnExit ? <li>{t('privacy.guest.clearsOnExit')}</li> : null}
        </ul>
      </section>
    </MotionSurface>
  )
}

/**
 * What a reader sees instead of the page once the two hours are up. A session that has ended cannot
 * leave the page readable behind it: the limit means the reading stops, so the words stop with it
 * and the only way back is to start again.
 *
 * The order is the reader's, not the rulebook's: what is true now (nothing was saved), then why the
 * page is gone and when it comes back, and only then the button. A reason that arrives after the
 * action is a reason the reader has already clicked past.
 */
export function GuestEndedNotice({
  t,
  onRestart,
}: {
  t: (key: string, values?: Record<string, string | number>) => string
  onRestart: () => void
}) {
  return (
    <MotionSurface id="public.guest-banner">
      <section
        role="status"
        aria-live="polite"
        data-guest-gated="true"
        data-guest-session="expired"
        dir="auto"
        className="mx-auto w-full max-w-2xl rounded-xl border border-dashed border-neutral-300 p-6 text-sm opacity-80 dark:border-neutral-700"
      >
        <p className="font-medium">{t('privacy.guest.expired')}</p>
        <p className="mt-1">{t('privacy.guest.endedSaved')}</p>
        <p className="mt-1">{t('privacy.guest.ended')}</p>
        <button
          type="button"
          onClick={onRestart}
          className="mt-3 min-h-9 rounded-lg border border-neutral-400/80 px-3 text-sm dark:border-neutral-600/80"
        >
          {t('privacy.guest.restart')}
        </button>
      </section>
    </MotionSurface>
  )
}
