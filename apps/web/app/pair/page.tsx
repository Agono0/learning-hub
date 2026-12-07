'use client'

/**
 * /pair (lane L5): where a browser presents the one-time pairing code. No code, no session: the
 * page never creates an owner by itself. The code comes from `learning-hub auth init` (first
 * time) or `auth pair-device` / the owner's signed-in session (more devices).
 */
import React, { useState } from 'react'
import { apiSend } from '@/lib/transport'
import { pairFailureMessage } from '@/lib/pair-failure'
import { Button, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pair-lane-catalogs'

/**
 * How long the "you are paired" line stays on screen before the redirect.
 *
 * The hold is deliberate. That sentence exists only in this document, and this document is replaced
 * by the navigation, so it has to paint before the load starts or it is never read at all. Removing
 * the hold - or shortening it below a paint - restores exactly the dead line this page used to
 * carry: `l5auth.done` rendered into a document that was already being thrown away. Do not treat it
 * as an optimisation.
 */
const PAIR_DONE_HOLD_MS = 900

export default function PairPage() {
  const { t, dir } = useAppTranslator()
  const [secret, setSecret] = useState('')
  const [device, setDevice] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      await apiSend('/api/auth/pair', 'POST', {
        secret: secret.trim(),
        deviceLabel: device.trim(),
      })
      // A full load is deliberate: this response sets the session cookie, and a fresh document is
      // what makes the app read it. Say the pairing landed before starting that load, because the
      // load replaces this document and nothing written here survives it.
      setDone(true)
      await new Promise((resolve) => setTimeout(resolve, PAIR_DONE_HOLD_MS))
      window.location.assign('/')
    } catch (err) {
      setMessage(pairFailureMessage(err, t))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div dir={dir} className="mx-auto max-w-md space-y-5 p-6">
      <h1 className="text-xl font-semibold">{t('l5auth.title')}</h1>
      <p className="text-sm opacity-80">{t('l5auth.subtitle')}</p>
      <p className="text-sm">{t('l5auth.reassure')}</p>
      <form onSubmit={submit} className="space-y-4">
        {/* Where a code comes from belongs to the field that takes it: as a hint the kit wires it
            through aria-describedby, so it is read with the input instead of sitting below the form.
            A refusal is about the code too, and the kit's field error is this page's one error
            rendering - role="alert", aria-invalid and the danger token - where the page used to draw
            a raw palette step of its own (#2936). */}
        <TextField
          label={t('l5auth.field.label')}
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          autoComplete="off"
          // A pairing secret is `lhp_` plus 32 random base64url bytes: case-sensitive, with no words
          // to correct. The phone must not capitalise the first character or replace a run with a
          // suggestion, and the keyboard stays a text one (#2936).
          autoCapitalize="none"
          autoCorrect="off"
          inputMode="text"
          maxLength={200}
          spellCheck={false}
          dir="ltr"
          required
          hint={t('l5auth.help.first')}
          error={message ?? undefined}
        />
        <TextField
          label={t('l5auth.field.device')}
          value={device}
          onChange={(e) => setDevice(e.target.value)}
          placeholder={t('l5auth.field.devicePlaceholder')}
          maxLength={120}
        />
        {done ? <p role="status">{t('l5auth.done')}</p> : null}
        <Button type="submit" disabled={busy || secret.trim().length < 10}>
          {busy ? t('l5auth.submitting') : t('l5auth.submit')}
        </Button>
      </form>
      <p className="text-xs opacity-70">{t('l5auth.help.more')}</p>
    </div>
  )
}
