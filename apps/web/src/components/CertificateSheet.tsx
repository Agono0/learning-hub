'use client'

/**
 * The printable certificate (spec LMS-231, LMS-233). Made only from the stored snapshot, so it
 * never reads current course data. It holds the title, the date, the hours and the code. The score
 * and the project names are there only when the reader ticks the box, and the box starts off. It
 * prints on A4 and Letter without clipping, reads right to left in Arabic, and is saved on the
 * device when printed to a file, never uploaded. A certificate that was revoked or has expired says
 * so on the sheet.
 */
import React from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { SHEET_PRINT_CSS, sheetStateKey, type SheetFacts } from '@learning-hub/core/courses'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export function CertificateSheet({
  facts,
  t,
  locale,
  verifyUrl,
}: {
  facts: SheetFacts
  t: Translator
  locale?: string
  /** Where this code can be checked, printed on the sheet. Omitted when the caller has no origin. */
  verifyUrl?: string | null
}) {
  const stateKey = sheetStateKey(facts.state)
  const date = new Date(facts.issuedAt).toLocaleDateString(t.locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const study = [
    facts.lessons !== null ? t.t('l9.sheet.lessons', { n: facts.lessons }) : null,
    facts.hours !== null ? t.t('l9.sheet.hours', { n: facts.hours }) : null,
    facts.scorePercent !== null ? t.t('l9.sheet.score', { n: facts.scorePercent }) : null,
  ].filter((x): x is string => x !== null)
  return (
    <section
      aria-label={t.t('l9.sheet.label')}
      dir={t.dir}
      data-testid="certificate-sheet"
      className="cert-sheet relative mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border-4 border-double border-amber-500/60 bg-white px-6 py-10 text-center text-neutral-900 shadow-sm sm:px-12"
    >
      <style>{SHEET_PRINT_CSS}</style>
      <div className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-600">
        {t.t('l9.sheet.heading')}
      </div>
      {stateKey ? (
        <p
          role="status"
          className="mt-3 text-sm font-semibold text-neutral-800"
          data-testid="sheet-state"
        >
          {t.t(stateKey)}
        </p>
      ) : null}
      <h2 dir="auto" className="mt-6 text-2xl font-bold sm:text-3xl">
        {facts.title}
      </h2>
      {study.length > 0 ? (
        <p className="mt-4 text-sm text-neutral-700" data-testid="sheet-study">
          {study.join(' · ')}
        </p>
      ) : null}
      {facts.projects.length > 0 ? (
        <p dir="auto" className="mt-1 text-sm text-neutral-700">
          {t.t('l9.sheet.projects', { list: facts.projects.join(', ') })}
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap items-end justify-center gap-10 text-xs text-neutral-600">
        <div>
          <div className="font-medium text-neutral-900" data-testid="sheet-date">
            {date}
          </div>
          <div>{t.t('l9.sheet.date')}</div>
        </div>
        <div>
          <div
            dir="ltr"
            className="font-mono font-medium text-neutral-900"
            data-testid="sheet-code"
          >
            {facts.code}
          </div>
          <div>{t.t('l9.sheet.code')}</div>
          {verifyUrl ? (
            <div
              dir="ltr"
              className="mt-1 text-[10px] text-neutral-600"
              data-testid="sheet-verify-url"
            >
              {verifyUrl}
            </div>
          ) : null}
        </div>
      </div>
      <p className="mt-8 text-xs text-neutral-600">{t.t('l9.sheet.note')}</p>
    </section>
  )
}

/** The controls beside the sheet: the score box (off), print and the device-only note. */
export function SheetControls({
  includeScore,
  onIncludeScore,
  hasScore,
  t,
}: {
  includeScore: boolean
  onIncludeScore: (v: boolean) => void
  hasScore: boolean
  t: Translator
}) {
  return (
    <div className="space-y-2 text-sm print:hidden" dir={t.dir}>
      {hasScore ? (
        <label className="flex min-h-11 items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={includeScore}
            onChange={(e) => onIncludeScore(e.target.checked)}
          />
          <span>{t.t('l9.sheet.includeScore')}</span>
        </label>
      ) : null}
      <p className="text-xs text-faint">{t.t('l9.sheet.device')}</p>
    </div>
  )
}
