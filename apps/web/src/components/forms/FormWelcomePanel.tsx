'use client'

/**
 * The welcome screen block (WSC-001, spec 14.93).
 *
 * One screen in front of the questions: a title, a body and the start
 * button's words. It sits at the top of the field list and is marked as a
 * screen rather than a question, because it has no response row, nothing to
 * require, and nothing for a condition to jump to (rule 4).
 *
 * The limits are the ones the server enforces, so the builder cannot type
 * something the save would refuse.
 */
import React, { useState } from 'react'
import { WELCOME_LIMITS, readWelcomeScreen } from '@learning-hub/core/forms'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { apiSend } from '@/lib/transport'
import { Button, Callout, TextArea, TextField, Toggle } from '@/ui'

export function FormWelcomePanel({
  formId,
  settings,
  saved,
  locale = 'en',
}: {
  formId: string
  settings: Record<string, unknown>
  saved: () => void
  /** The reader's locale for the copy; English until the workspace is. */
  locale?: string
}) {
  const tr = createTranslator(locale)
  const screen = readWelcomeScreen(settings)
  const [on, setOn] = useState(screen.enabled)
  const [title, setTitle] = useState(screen.title)
  const [body, setBody] = useState(screen.body)
  const [buttonLabel, setButtonLabel] = useState(screen.buttonLabel)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await apiSend(`/api/forms/${formId}`, 'PATCH', {
        settings: {
          welcome: {
            enabled: on,
            title: title.trim(),
            body: body.trim(),
            // The image is not offered here yet; the saved id is carried so a
            // screen that has one is never silently stripped.
            imageId: screen.imageId,
            buttonLabel: buttonLabel.trim(),
          },
        },
      })
      setNotice(tr.t('l7.forms.welcome.saved'))
      saved()
    } catch (e) {
      setError(e instanceof Error ? e.message : tr.t('l7.forms.welcome.failed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} aria-labelledby="fw-title" className="panel space-y-3">
      <h2 id="fw-title" className="text-lg font-semibold">
        {tr.t('l7.forms.welcome.title')}
      </h2>
      <p className="text-sm text-tertiary">{tr.t('l7.forms.welcome.hint')}</p>
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {notice ? <Callout tone="success">{notice}</Callout> : null}
      <Toggle
        checked={on}
        onChange={setOn}
        label={tr.t('l7.forms.welcome.toggle')}
        description={tr.t('l7.forms.welcome.toggle.hint')}
      />
      {on ? (
        <>
          <TextField
            label={tr.t('l7.forms.welcome.title.label')}
            maxLength={WELCOME_LIMITS.titleChars}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <TextArea
            label={tr.t('l7.forms.welcome.body.label')}
            rows={4}
            maxLength={WELCOME_LIMITS.bodyChars}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            hint={tr.t('l7.forms.welcome.body.hint')}
          />
          <TextField
            label={tr.t('l7.forms.welcome.button.label')}
            maxLength={WELCOME_LIMITS.buttonChars}
            value={buttonLabel}
            onChange={(e) => setButtonLabel(e.target.value)}
            hint={tr.t('l7.forms.welcome.button.hint')}
          />
        </>
      ) : null}
      <Button type="submit" loading={busy}>
        {tr.t('l7.forms.welcome.save')}
      </Button>
    </form>
  )
}
