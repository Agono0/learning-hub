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
import type { GuestView } from '@learning-hub/core/privacy/guest'

export function GuestBanner({
  view,
  t,
  onRestart,
}: {
  view: GuestView
  t: (key: string, values?: Record<string, string | number>) => string
  onRestart: () => void
}) {
  const expired = view.state === 'expired'
  return (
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
      {expired ? (
        <button
          type="button"
          onClick={onRestart}
          className="mt-2 min-h-9 rounded-lg border border-neutral-400/80 px-3 text-sm dark:border-neutral-600/80"
        >
          {t('privacy.guest.restart')}
        </button>
      ) : null}
    </section>
  )
}
