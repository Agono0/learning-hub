'use client'

/**
 * Check a certificate code without an account (spec LMS-133, LMS-233). A person types the code and
 * sees whether it is real, its state, the course title and the dates, and a name only if the
 * holder chose to show it. A code that is mistyped, partial or unknown gets the same short answer,
 * with no suggestions. A valid code is not proof of identity, and the page says so. The limit on
 * checks is stated when it is hit.
 */
import React, { useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import type { PublicVerifyBody } from '@learning-hub/core/courses'
import { Button, Panel } from '@/ui'
import { HubApiError, apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

export function VerifyResult({
  check,
  t,
  locale = 'en',
}: {
  check: PublicVerifyBody
  t: Translator
  locale?: string
}) {
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { timeZone: 'UTC' })
  if (!check.found) {
    return (
      <p role="status" className="text-sm" data-testid="verify-miss">
        {t.t('l9.verify.miss')}
      </p>
    )
  }
  return (
    <div role="status" className="space-y-1 text-sm" data-testid="verify-hit">
      <p className="font-semibold">{t.t(`l9.verify.state.${check.state}`)}</p>
      <p dir="auto">{check.courseTitle}</p>
      {check.holderName ? (
        <p dir="auto">{t.t('l9.verify.holder', { name: check.holderName })}</p>
      ) : null}
      {check.issuedAt ? <p>{t.t('l9.verify.issued', { date: day(check.issuedAt) })}</p> : null}
      {check.expiresAt ? <p>{t.t('l9.verify.expires', { date: day(check.expiresAt) })}</p> : null}
      {check.state !== 'revoked' ? (
        <p className="text-xs text-faint">{t.t('l9.verify.notIdentity')}</p>
      ) : null}
    </div>
  )
}

export function CertificateVerify({ locale = 'en' }: { locale?: string }) {
  const t = useAppTranslator(locale)
  const [code, setCode] = useState('')
  const [check, setCheck] = useState<PublicVerifyBody | null>(null)
  // Set when the server said 429. The wait comes from Retry-After (`retryAfterMs`); the server's
  // `message` is English prose and its `error` is the machine code, so neither is shown.
  const [limited, setLimited] = useState<{ retryAfterMs: number | undefined } | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  const run = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setFailed(false)
    setLimited(null)
    try {
      const res = await apiGet<{ check: PublicVerifyBody }>('/api/verify/certificate', {
        code: code.trim(),
      })
      setCheck(res.check)
    } catch (err) {
      setCheck(null)
      if (err instanceof HubApiError && err.status === 429)
        setLimited({ retryAfterMs: err.retryAfterMs })
      else setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="mx-auto max-w-xl space-y-4 rounded-3xl" dir={t.dir} data-testid="verify">
      <div className="space-y-1">
        <h1 className="text-lg font-semibold">{t.t('l9.verify.title')}</h1>
        <p className="text-xs text-faint">{t.t('l9.verify.intro')}</p>
      </div>
      <form onSubmit={(e) => void run(e)} className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm">
          <span className="block text-xs text-faint">{t.t('l9.verify.field')}</span>
          <input
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            maxLength={64}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="[@media(pointer:coarse)]:min-h-11 w-56 rounded-xl border border-white/10 bg-white/5 px-3 py-2 font-mono text-sm text-current"
          />
        </label>
        <Button type="submit" disabled={busy || code.trim() === ''}>
          {t.t('l9.verify.check')}
        </Button>
      </form>
      {limited ? (
        <p role="alert" className="text-sm" data-testid="verify-limited">
          {limited.retryAfterMs === undefined
            ? t.t('l9.verify.limited.soon')
            : t.t('l9.verify.limited', {
                count: Math.max(1, Math.ceil(limited.retryAfterMs / 1000)),
              })}
        </p>
      ) : null}
      {failed ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.verify.err')}
        </p>
      ) : null}
      {check ? <VerifyResult check={check} t={t} locale={locale} /> : null}
      <p className="text-xs text-faint">{t.t('l9.verify.privacy')}</p>
    </Panel>
  )
}
