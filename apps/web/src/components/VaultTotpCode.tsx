'use client'

/**
 * The authenticator code of a vault note (ENC-070).
 *
 * A note carries its setup key on a line that starts with `totp:`, or as an `otpauth://totp/` link
 * on any line. While the note is open this shows the current code and the seconds left in the
 * step. The code is worked out here from the device clock and recomputed at the step boundary, it
 * is never logged and there is no button that copies it, and it is not in the tree at all while the
 * note is masked, because the caller mounts this only for an opened note.
 */
import { useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_TOTP,
  decodeTotpSecret,
  displayCode,
  nextBoundaryMs,
  parseOtpauth,
  secondsRemaining,
  timeStep,
  totpCode,
  type TotpParams,
} from '@learning-hub/core/vault-items/totp'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--vault-items'

const SETUP_LINE = /^\s*totp\s*[:=]\s*(.+?)\s*$/im
const OTPAUTH_LINE = /(otpauth:\/\/totp\/\S+)/i

/** The setup key and parameters a note carries, or null when it carries none. */
export function totpSetupOf(
  body: string,
): { bytes: Uint8Array; params: TotpParams } | 'invalid' | null {
  const uri = body.match(OTPAUTH_LINE)?.[1]
  const parsed = uri ? parseOtpauth(uri) : null
  const key = parsed?.secret ?? body.match(SETUP_LINE)?.[1]
  if (!key) return uri ? 'invalid' : null
  const decoded = decodeTotpSecret(key)
  return decoded.ok ? { bytes: decoded.bytes, params: parsed?.params ?? DEFAULT_TOTP } : 'invalid'
}

export function VaultTotpCode({ body }: { body: string }) {
  const { t } = useAppTranslator()
  const setup = useMemo(() => totpSetupOf(body), [body])
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (setup === null || setup === 'invalid') return
    // Wake at the step boundary, not on a ticking interval, so the shown code is never stale.
    const wait = Math.min(
      1000,
      Math.max(50, nextBoundaryMs(Date.now(), setup.params.periodSeconds) - Date.now()),
    )
    const timer = window.setTimeout(() => setNow(Date.now()), wait)
    return () => window.clearTimeout(timer)
  }, [setup, now])

  if (setup === null) return null
  if (setup === 'invalid') {
    return (
      <p className="text-sm text-[var(--danger-text)]" data-testid="pv-totp-invalid">
        {t('vaultitems.totp.invalid')}
      </p>
    )
  }
  const code = totpCode(setup.bytes, timeStep(now, setup.params.periodSeconds), setup.params)
  return (
    <section className="space-y-1" aria-labelledby="pv-totp-h" data-testid="pv-totp">
      <h4 id="pv-totp-h" className="label">
        {t('vaultitems.totp.heading')}
      </h4>
      <p
        className="font-mono text-2xl tracking-widest text-strong"
        dir="ltr"
        data-vault-secret=""
        aria-label={t('vaultitems.totp.code', {
          code: code.split('').join(' '),
          seconds: secondsRemaining(now, setup.params.periodSeconds),
        })}
      >
        {displayCode(code, true)}
      </p>
      <p className="text-xs text-tertiary">{t('vaultitems.totp.hint')}</p>
    </section>
  )
}
