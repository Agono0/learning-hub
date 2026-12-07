'use client'

/**
 * Check a certificate code without an account (spec LMS-133, LMS-233). A person types the code and
 * sees whether it is real, its state, the course title and the dates, and a name only if the
 * holder chose to show it. A code that is mistyped, partial or unknown gets the same short answer,
 * with no suggestions. A valid code is not proof of identity, and the page says so. The limit on
 * checks is stated when it is hit.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import type { PublicVerifyBody } from '@learning-hub/core/courses'
import { Button, Panel, TextField } from '@/ui'
import { HubApiError, apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export function VerifyResult({
  check,
  t,
  locale,
}: {
  check: PublicVerifyBody
  t: Translator
  locale?: string
}) {
  const day = (iso: string) => new Date(iso).toLocaleDateString(t.locale, { timeZone: 'UTC' })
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

export function CertificateVerify({
  locale,
  initialCode = '',
}: {
  locale?: string
  initialCode?: string
}) {
  const t = useAppTranslator(locale)
  const [code, setCode] = useState(initialCode.slice(0, 64))
  const requestId = useRef(0)
  const [check, setCheck] = useState<PublicVerifyBody | null>(null)
  const [limited, setLimited] = useState(false)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (value: string) => {
    const id = ++requestId.current
    setBusy(true)
    setCheck(null)
    setFailed(false)
    setLimited(false)
    try {
      const res = await apiGet<{ check: PublicVerifyBody }>('/api/verify/certificate', {
        code: value.trim().slice(0, 64),
      })
      if (id !== requestId.current) return
      setCheck(res.check)
    } catch (err) {
      if (id !== requestId.current) return
      setCheck(null)
      if (err instanceof HubApiError && err.status === 429) setLimited(true)
      else setFailed(true)
    } finally {
      if (id === requestId.current) setBusy(false)
    }
  }, [])

  useEffect(() => {
    const value = initialCode.trim().slice(0, 64)
    setCode(value)
    if (value) void load(value)
    return () => {
      requestId.current += 1
    }
  }, [initialCode, load])

  const run = (e: React.FormEvent) => {
    e.preventDefault()
    void load(code)
  }

  return (
    <Panel className="mx-auto max-w-xl space-y-4 rounded-3xl" dir={t.dir} data-testid="verify">
      <div className="space-y-1">
        <h1 className="text-lg font-semibold">{t.t('l9.verify.title')}</h1>
        <p className="text-xs text-faint">{t.t('l9.verify.intro')}</p>
      </div>
      <form onSubmit={(e) => void run(e)} className="flex flex-wrap items-end gap-2">
        <TextField
          label={t.t('l9.verify.field')}
          dir="ltr"
          autoComplete="off"
          spellCheck={false}
          maxLength={64}
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <Button type="submit" disabled={busy || code.trim() === ''}>
          {t.t('l9.verify.check')}
        </Button>
      </form>
      {limited ? (
        <p role="alert" className="text-sm" data-testid="verify-limited">
          {t.t('l9.cert.err.rate_limited')}
        </p>
      ) : null}
      {failed ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.verify.err')}
        </p>
      ) : null}
      {check ? <VerifyResult check={check} t={t} locale={t.locale} /> : null}
      <p className="text-xs text-faint">{t.t('l9.verify.privacy')}</p>
    </Panel>
  )
}
