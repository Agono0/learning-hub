'use client'

/**
 * The passage editor (spec 24/09 ARE-129).
 *
 * The author declares the language and the direction follows it, but can be
 * overridden (LAN-003). Footnotes attach to a selected span of the body, which
 * is why the anchor is picked from the text rather than typed freely: a marker
 * with no span to sit on cannot render. The word count and reading estimate are
 * live, and a passage a running exam is reading shows why it will not save.
 *
 * Bilingual and RTL-safe, like the question editor beside it.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core'
import {
  addFootnote,
  passageStats,
  removeFootnote,
  updateFootnote,
  validateExamPassage,
  type ExamPassageDraft,
  type ExamTextDirection,
} from '@learning-hub/core/exam-corpus'
import { Button, Callout, IconButton, Panel, SelectField, TextArea, TextField } from '@/ui'

export interface PassageEditorProps {
  draft: ExamPassageDraft
  onChange: (next: ExamPassageDraft) => void
  /** True when a running attempt reads this passage (ARE-129 rule 4). */
  locked?: boolean
  locale?: string
}

export function PassageEditor({
  draft,
  onChange,
  locked = false,
  locale = 'en',
}: PassageEditorProps) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const violations = useMemo(() => validateExamPassage(draft), [draft])
  const stats = useMemo(() => passageStats(draft), [draft])
  const violationFor = (path: string) => violations.find((v) => v.path === path)

  return (
    <div dir={dir} className="space-y-4">
      {locked ? (
        <Callout tone="warning" title={t('exam.passage.editor.title')}>
          {t('exam.passage.locked')}
        </Callout>
      ) : null}

      <Panel className="space-y-3">
        <TextField
          label={t('exam.passage.title')}
          value={draft.title}
          onChange={(event) => onChange({ ...draft, title: event.target.value })}
          error={violationFor('title') ? t(violationFor('title')!.messageKey) : undefined}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <SelectField
            label={t('exam.passage.language')}
            value={draft.language}
            onChange={(event) => {
              const language = event.target.value as 'ar' | 'en'
              // Direction follows the language unless the author overrode it.
              const direction: ExamTextDirection =
                draft.direction === 'auto' ? 'auto' : language === 'ar' ? 'rtl' : 'ltr'
              onChange({ ...draft, language, direction })
            }}
          >
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </SelectField>
          <SelectField
            label={t('exam.passage.direction')}
            value={draft.direction}
            onChange={(event) =>
              onChange({ ...draft, direction: event.target.value as ExamTextDirection })
            }
          >
            <option value="auto">{t('exam.corpus.direction.auto')}</option>
            <option value="rtl">{t('exam.corpus.direction.rtl')}</option>
            <option value="ltr">{t('exam.corpus.direction.ltr')}</option>
          </SelectField>
          <TextField
            label={t('exam.passage.wordsPerMinute')}
            inputMode="numeric"
            value={draft.wordsPerMinute === null ? '' : String(draft.wordsPerMinute)}
            onChange={(event) => {
              const raw = event.target.value.trim()
              const parsed = Number(raw)
              onChange({
                ...draft,
                wordsPerMinute:
                  raw === '' || !Number.isFinite(parsed) || parsed <= 0 ? null : parsed,
              })
            }}
            error={
              violationFor('wordsPerMinute')
                ? t(violationFor('wordsPerMinute')!.messageKey)
                : undefined
            }
          />
        </div>
        <TextArea
          label={t('exam.passage.body')}
          value={draft.body}
          onChange={(event) => onChange({ ...draft, body: event.target.value })}
          error={violationFor('body') ? t(violationFor('body')!.messageKey) : undefined}
          hint={
            stats.readingMinutes === null
              ? t('exam.passage.words', { count: stats.words })
              : `${t('exam.passage.words', { count: stats.words })} · ${t(
                  'exam.passage.readingMinutes',
                  { count: stats.readingMinutes },
                )}`
          }
        />
      </Panel>

      <Panel className="space-y-3">
        <h3 className="text-sm font-semibold">{t('exam.passage.footnotes')}</h3>
        {draft.footnotes.map((note) => (
          <div key={note.id} className="space-y-2 rounded-md border p-3">
            <div className="flex items-end gap-2">
              <TextField
                className="flex-1"
                label={t('exam.passage.footnote.anchor')}
                value={note.anchor}
                onChange={(event) =>
                  onChange(updateFootnote(draft, note.id, { anchor: event.target.value }))
                }
                error={
                  violationFor(`footnotes.${draft.footnotes.indexOf(note)}.anchor`)
                    ? t(
                        violationFor(`footnotes.${draft.footnotes.indexOf(note)}.anchor`)!
                          .messageKey,
                      )
                    : undefined
                }
              />
              <IconButton
                label={t('exam.passage.footnote.remove')}
                onClick={() => onChange(removeFootnote(draft, note.id))}
              >
                ×
              </IconButton>
            </div>
            <TextField
              label={t('exam.passage.footnote.text')}
              value={note.text}
              onChange={(event) =>
                onChange(updateFootnote(draft, note.id, { text: event.target.value }))
              }
            />
          </div>
        ))}
        <Button
          onClick={() =>
            onChange(
              addFootnote(draft, {
                id: `f-${draft.footnotes.length + 1}`,
                anchor: '',
                text: '',
              }),
            )
          }
        >
          {t('exam.passage.footnote.add')}
        </Button>
      </Panel>

      {violations.length > 0 ? (
        <Callout tone="warning" title={t('exam.corpus.health.errors')}>
          <ul className="list-disc space-y-1 ps-5 text-sm">
            {violations.map((violation) => (
              <li key={`${violation.code}:${violation.path}`}>{t(violation.messageKey)}</li>
            ))}
          </ul>
        </Callout>
      ) : null}
    </div>
  )
}
