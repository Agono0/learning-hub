import React from 'react'
import {
  DENIAL_CHROME,
  DENIAL_COPY,
  ERROR_COPY,
  denialParts,
  type CopyLang,
  type CopyVars,
  type DenialCopyEntry,
} from '@learning-hub/core/permissions/denial-copy'

/**
 * A denial shown in place of content (spec 11.38, PRM-423, PRM-424, PRM-426, PRM-427).
 *
 * The three parts are paragraphs: what happened, why, and what to do next. The next-step button
 * comes first. The details line is collapsed and carries the code and the request id. A failed check
 * uses its own error state, which never shares strings with a denial and never suggests asking an owner.
 */

export interface DenialProps {
  readonly lang: CopyLang
  readonly code: string
  readonly vars: CopyVars
  readonly requestId: string
  readonly onNextStep?: (kind: DenialCopyEntry['nextKind']) => void
}

export function Denial({ lang, code, vars, requestId, onNextStep }: DenialProps) {
  const parts = denialParts(code, lang, vars)
  const entry = DENIAL_COPY.find((row) => row.code === code)
  const chrome = DENIAL_CHROME[lang]
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  if (!parts || !entry) {
    // An unknown code shows the base message and the code, never a generic line (PRM-422 rule 5).
    return (
      <section lang={lang} dir={dir} role="alert" aria-live="polite" data-testid="denial">
        <p>{code}</p>
        <DetailsLine lang={lang} code={code} requestId={requestId} />
      </section>
    )
  }

  const nextLabel = chrome.action[entry.nextKind]
  return (
    <section lang={lang} dir={dir} role="alert" aria-live="polite" data-testid="denial">
      <p className="font-medium">{chrome.icon}</p>
      {entry.nextKind !== 'none' && nextLabel && (
        <button type="button" onClick={() => onNextStep?.(entry.nextKind)} data-testid="denial-next">
          {nextLabel}
        </button>
      )}
      <p data-testid="denial-what">{parts.what}</p>
      <p data-testid="denial-why">{parts.why}</p>
      <p data-testid="denial-next-text">{parts.next}</p>
      <DetailsLine lang={lang} code={code} requestId={requestId} />
    </section>
  )
}

function DetailsLine({ lang, code, requestId }: { lang: CopyLang; code: string; requestId: string }) {
  const chrome = DENIAL_CHROME[lang]
  return (
    <details className="text-xs opacity-70">
      <summary>{chrome.details}</summary>
      <p>
        <span dir="ltr">{code}</span> · <span dir="ltr">{requestId}</span>
      </p>
    </details>
  )
}

/** The error state for a check that failed. Separate from the denial, with its own copy (PRM-426). */
export function AccessCheckError({ lang, onRetry }: { lang: CopyLang; onRetry?: () => void }) {
  const parts = ERROR_COPY[lang]
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  return (
    <section lang={lang} dir={dir} role="alert" aria-live="polite" data-testid="access-check-error">
      <p>{parts.what}</p>
      <p>{parts.why}</p>
      <p>{parts.next}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} data-testid="access-check-retry">
          {lang === 'ar' ? 'حاول مرة أخرى' : 'Try again'}
        </button>
      )}
    </section>
  )
}
