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
import {
  TIME_ESTIMATE_BUCKETS,
  WELCOME_LIMITS,
  readTimeEstimate,
  readWelcomeScreen,
  type TimeEstimateBucket,
} from '@learning-hub/core/forms'
import { apiSend } from '@/lib/transport'
import { Button, Callout, SelectField, TextArea, TextField, Toggle } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './forms-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

export function FormWelcomePanel({
  formId,
  settings,
  saved,
  locale: requestedLocale,
}: {
  formId: string
  settings: Record<string, unknown>
  saved: () => void
  /** The reader's locale for the copy; English until the workspace is. */
  locale?: string
}) {
  const tr = useAppTranslator(requestedLocale)
  const locale = tr.locale
  const screen = readWelcomeScreen(settings)
  const [on, setOn] = useState(screen.enabled)
  const [title, setTitle] = useState(screen.title)
  const [body, setBody] = useState(screen.body)
  const [buttonLabel, setButtonLabel] = useState(screen.buttonLabel)
  const estimate = readTimeEstimate(settings)
  // '' means the owner states no estimate (FTE-001 rule 7: removing it removes
  // it everywhere, because the page reads only this setting).
  const [estimateBucket, setEstimateBucket] = useState<string>(estimate?.bucket ?? '')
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
          // FTE-001 rules 1 and 5: a stated bucket, with the phrase written for
          // each language the form can be read in. No computed number, and a
          // language with no phrase shows nothing rather than guessing.
          timeEstimate:
            estimateBucket === ''
              ? null
              : {
                  bucket: estimateBucket,
                  labels: {
                    en: tr.t(`l7.forms.estimate.${estimateBucket}.en`),
                    ar: tr.t(`l7.forms.estimate.${estimateBucket}.ar`),
                  },
                },
        },
      })
      setNotice(tr.t('l7.forms.welcome.saved'))
      saved()
    } catch (e) {
      // The thrown message is a server sentence or a code, and either one lands
      // in the reader's language only through the shared write-failure words.
      setError(writeFailureText(e, 'failure.what.change'))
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
          <SelectField
            label={tr.t('l7.forms.estimate.label')}
            value={estimateBucket}
            onChange={(e) => setEstimateBucket(e.target.value)}
            hint={tr.t('l7.forms.estimate.hint')}
          >
            <option value="">{tr.t('l7.forms.estimate.none')}</option>
            {TIME_ESTIMATE_BUCKETS.map((bucket: TimeEstimateBucket) => (
              <option key={bucket} value={bucket}>
                {tr.t(`l7.forms.estimate.${bucket}.en`)}
              </option>
            ))}
          </SelectField>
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
