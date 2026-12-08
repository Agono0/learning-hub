'use client'

/**
 * /pair (lane L5): where a browser presents the one-time pairing code. No code, no session: the
 * page never creates an owner by itself. The code comes from `learning-hub auth init` (first
 * time) or `auth pair-device` / the owner's signed-in session (more devices).
 */
import React, { useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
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

/**
 * The shortest code the server accepts, from its own schema (`src/server/handlers/auth/pair/route.ts`,
 * `secret: z.string().trim().min(10)`). The submit stays disabled below it so the page cannot build a
 * request the server rejects on shape.
 */
const SECRET_MIN = 10

export default function PairPage() {
  const { t, dir } = useAppTranslator()
  const [secret, setSecret] = useState('')
  const [device, setDevice] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [ownerExists, setOwnerExists] = useState(false)

  /**
   * An install that already has an owner has nothing to offer this page: the POST would answer 409
   * after the reader had typed a code in. `GET /api/auth/pair` answers that one question, so the page
   * asks it once on mount and closes the form when the answer is yes (#2936).
   */
  useEffect(() => {
    let live = true
    void apiGet<{ ownerInitialized: boolean }>('/api/auth/pair')
      .then((state) => {
        if (live && state.ownerInitialized) setOwnerExists(true)
      })
      // A failed check leaves the form open. The POST still answers, and a page that closed itself
      // because a read failed would refuse a pairing that is still possible.
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [])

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
            a raw palette step of its own (#2936). The owner line is the same field error: it is the
            reason this form is closed, and it says so where the code is taken. */}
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
          disabled={ownerExists}
          // Both halves of "where a code comes from" belong to the field: as the hint they are
          // wired through `aria-describedby` (Field.tsx:37-46) and read with the input. The second
          // sentence used to sit below the form as its own paragraph, where a screen reader met it
          // after the submit button and nothing tied it to the code (#2936).
          hint={
            <>
              {t('l5auth.help.first')} {t('l5auth.help.more')}
            </>
          }
          error={ownerExists ? t('l5auth.error.owner') : (message ?? undefined)}
        />
        <TextField
          label={t('l5auth.field.device')}
          value={device}
          onChange={(e) => setDevice(e.target.value)}
          placeholder={t('l5auth.field.devicePlaceholder')}
          maxLength={120}
          disabled={ownerExists}
        />
        {done ? <p role="status">{t('l5auth.done')}</p> : null}
        <Button type="submit" disabled={ownerExists || busy || secret.trim().length < SECRET_MIN}>
          {busy ? t('l5auth.submitting') : t('l5auth.submit')}
        </Button>
      </form>
      {secret.trim().length > 0 && secret.trim().length < SECRET_MIN ? (
        <p className="text-xs opacity-70" data-hint="code-length">
          {t('l5auth.help.codeLength', { min: SECRET_MIN })}
        </p>
      ) : null}
    </div>
  )
}
