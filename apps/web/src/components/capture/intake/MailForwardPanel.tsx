'use client'

/**
 * The mail tab on `/ingest` (spec 17.20, MAIL-002 and MAIL-004).
 *
 * A forwarded email pasted here becomes one capture, and the panel says what it read before it
 * saves: who originally sent it, when, and how deep the chain goes. A chain deeper than five levels
 * is flattened with a note rather than saved as forty lines of `>` (rule 4). The subject becomes the
 * title, trimmed at two hundred characters with the full subject kept beside it (rule 5).
 *
 * Attachments are named, measured and judged here: a file over the per-file or total limit is
 * dropped with its reason, and a type this build cannot preview says so instead of pretending. The
 * body is not uploaded by this panel; the capture route takes text and a source title.
 */
import { useMemo, useState } from 'react'

import {
  flattenChain,
  parseForward,
  type ForwardInfo,
} from '@learning-hub/core/capture/mail-forward'
import {
  keepAttachments,
  mapMail,
  previewable,
  type MailAttachment,
} from '@learning-hub/core/capture/mail-mapping'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, Panel, TextArea, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../capture-lane-catalogs'

export function MailForwardPanel({ onCaptured }: { onCaptured?: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [attachments, setAttachments] = useState<MailAttachment[]>([])
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')

  const forward: ForwardInfo = useMemo(() => parseForward(body), [body])
  const chain = useMemo(() => flattenChain(forward), [forward])
  const plan = useMemo(
    () => mapMail({ subject, html: null, text: body, attachments }),
    [attachments, body, subject],
  )
  const kept = useMemo(() => keepAttachments(attachments), [attachments])

  const save = async () => {
    setStatus('saving')
    try {
      await apiSend('/api/hud/capture', 'POST', {
        text: body,
        ...(plan.title !== '' ? { sourceTitle: plan.title } : {}),
      })
      setSubject('')
      setBody('')
      setAttachments([])
      setStatus('saved')
      onCaptured?.()
    } catch {
      setStatus('failed')
    }
  }

  return (
    <Panel title={t('capture.mail.heading')}>
      <div className="space-y-3">
        <TextField
          label={t('capture.mail.subject')}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          hint={plan.fullSubject !== null ? t('capture.mail.subjectTrimmed') : undefined}
        />
        <TextArea
          label={t('capture.mail.paste')}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={8}
        />

        {forward.depth > 0 && (
          <div className="space-y-1 text-xs opacity-80">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">
                {t('capture.mail.depth')}: {chain.depth}
              </Badge>
              {chain.flattened && <Badge tone="warning">{t('capture.mail.flattened')}</Badge>}
            </div>
            {forward.originalSender !== null && (
              <p>
                {t('capture.mail.originalSender')}: {forward.originalSender}
              </p>
            )}
            {forward.originalDate !== null && (
              <p>
                {t('capture.mail.originalDate')}: {forward.originalDate}
              </p>
            )}
          </div>
        )}

        <div className="space-y-1">
          <label className="text-sm font-medium">{t('capture.mail.attachments')}</label>
          <input
            type="file"
            multiple
            className="block w-full text-sm"
            onChange={(e) => {
              const next = Array.from(e.target.files ?? []).map((file) => ({
                name: file.name,
                mimeType: file.type || 'application/octet-stream',
                byteSize: file.size,
                contentId: null,
              }))
              setAttachments(next)
            }}
          />
          {attachments.length > 0 && (
            <ul className="space-y-1 text-xs opacity-80">
              {attachments.map((attachment) => {
                const dropped = kept.dropped.some((entry) => entry.name === attachment.name)
                const view = previewable(attachment.mimeType)
                return (
                  <li key={attachment.name}>
                    {attachment.name}
                    {dropped ? ` · ${t('capture.mail.dropped')}` : ''}
                    {!dropped && view.warning !== null ? ` · ${t(view.warning)}` : ''}
                  </li>
                )
              })}
            </ul>
          )}
          {kept.dropped.length > 0 && (
            <Callout tone="warning">
              {kept.note === null ? t('capture.mail.droppedCount') : t(kept.note)}:{' '}
              {kept.dropped.map((entry) => entry.name).join(', ')}
            </Callout>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            loading={status === 'saving'}
            disabled={body.trim() === ''}
            onClick={() => void save()}
          >
            {t('capture.mail.save')}
          </Button>
          {status === 'saved' && (
            <span className="text-sm opacity-80">{t('capture.quick.saved')}</span>
          )}
          {status === 'failed' && (
            <span role="alert" className="text-sm text-danger-text">
              {t('capture.quick.failed')}
            </span>
          )}
        </div>
      </div>
    </Panel>
  )
}
