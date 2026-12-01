'use client'

/**
 * The question editor (spec 24/09 ARE-128, ARE-131, ARE-132; ARE-186 provenance).
 *
 * Pure presentation over a draft: every change goes out through `onChange`, and
 * every rule comes from the core module the server uses, so the editor never
 * disagrees with what a save would accept. Violations are shown against the
 * field that broke them; health-check hints are shown as hints, never as
 * blocks, because the spec separates the save bar from the quality bar.
 *
 * Bilingual and RTL-safe: the reader's direction comes from the translator and
 * spacing uses logical properties, so the same component reads correctly in
 * Arabic and in English.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core'
import {
  addChoiceOption,
  addMediaRef,
  removeChoiceOption,
  removeMediaRef,
  setOptionCorrect,
  setOptionFeedback,
  setOptionText,
  updateMediaRef,
  validateExamQuestion,
  type ExamPassage,
  type ExamQuestionDraft,
  type ExamTextDirection,
} from '@learning-hub/core/exam-corpus'
import { provenanceLabelKey, type ExamQuestionSource } from '@learning-hub/core/exam-attribution'
import { Button, Callout, IconButton, Panel, SelectField, TextArea, TextField } from '@/ui'

const SOURCES: readonly ExamQuestionSource[] = [
  'authored',
  'pasted',
  'file_import',
  'deck_import',
  'web_capture',
  'unknown',
]

export interface QuestionEditorProps {
  draft: ExamQuestionDraft
  onChange: (next: ExamQuestionDraft) => void
  /** Live passages of this profile, for the reading-passage picker. */
  passages?: readonly Pick<ExamPassage, 'stableId' | 'title'>[]
  locale?: string
}

export function QuestionEditor({
  draft,
  onChange,
  passages = [],
  locale = 'en',
}: QuestionEditorProps) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const violations = useMemo(() => validateExamQuestion(draft), [draft])
  const violationFor = (path: string) => violations.find((v) => v.path === path)
  const media = draft.payload.media ?? []

  return (
    <div dir={dir} className="space-y-4">
      <Panel className="space-y-3">
        <TextField
          label={t('exam.corpus.question.prompt')}
          value={draft.prompt}
          onChange={(event) => onChange({ ...draft, prompt: event.target.value })}
          error={violationFor('prompt') ? t(violationFor('prompt')!.messageKey) : undefined}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            label={t('exam.corpus.question.direction')}
            value={draft.promptDirection}
            onChange={(event) =>
              onChange({ ...draft, promptDirection: event.target.value as ExamTextDirection })
            }
          >
            <option value="auto">{t('exam.corpus.direction.auto')}</option>
            <option value="rtl">{t('exam.corpus.direction.rtl')}</option>
            <option value="ltr">{t('exam.corpus.direction.ltr')}</option>
          </SelectField>
          <SelectField
            label={t('exam.corpus.question.passage')}
            value={draft.passageStableId ?? ''}
            onChange={(event) =>
              onChange({
                ...draft,
                passageStableId: event.target.value === '' ? null : event.target.value,
              })
            }
          >
            <option value="">{t('exam.corpus.question.passageNone')}</option>
            {passages.map((passage) => (
              <option key={passage.stableId} value={passage.stableId}>
                {passage.title}
              </option>
            ))}
          </SelectField>
        </div>
      </Panel>

      {draft.payload.kind === 'choice' ? (
        <Panel className="space-y-3">
          <h3 className="text-sm font-semibold">{t('exam.corpus.question.options')}</h3>
          {draft.payload.options.map((option) => (
            <div key={option.id} className="space-y-2 rounded-md border p-3">
              <div className="flex items-end gap-2">
                <TextField
                  className="flex-1"
                  label={t('exam.corpus.question.optionText')}
                  value={option.text}
                  onChange={(event) =>
                    onChange(setOptionText(draft, option.id, event.target.value))
                  }
                />
                <label className="flex items-center gap-2 pb-2 text-sm">
                  <input
                    type="radio"
                    name="exam-correct-option"
                    checked={option.correct}
                    onChange={() => onChange(setOptionCorrect(draft, option.id))}
                  />
                  {t('exam.corpus.question.optionCorrect')}
                </label>
                <IconButton
                  label={t('exam.corpus.question.removeOption')}
                  onClick={() => onChange(removeChoiceOption(draft, option.id))}
                >
                  ×
                </IconButton>
              </div>
              <TextField
                label={t('exam.corpus.question.optionFeedback')}
                value={option.feedback ?? ''}
                onChange={(event) =>
                  onChange(setOptionFeedback(draft, option.id, event.target.value))
                }
              />
            </div>
          ))}
          <Button onClick={() => onChange(addChoiceOption(draft, nextOptionId(draft)))}>
            {t('exam.corpus.question.addOption')}
          </Button>
        </Panel>
      ) : null}

      <Panel className="space-y-2">
        <TextArea
          label={t('exam.corpus.question.explanation')}
          hint={t('exam.corpus.question.explanationHint')}
          value={draft.explanation}
          onChange={(event) => onChange({ ...draft, explanation: event.target.value })}
        />
      </Panel>

      <Panel className="space-y-3">
        <h3 className="text-sm font-semibold">{t('exam.corpus.media.title')}</h3>
        {media.map((ref) => (
          <div key={ref.id} className="space-y-2 rounded-md border p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                label={t('exam.corpus.media.kind')}
                value={ref.kind}
                onChange={(event) =>
                  onChange(
                    updateMediaRef(draft, ref.id, {
                      kind: event.target.value as 'image' | 'audio',
                    }),
                  )
                }
              >
                <option value="image">{t('exam.corpus.media.kind.image')}</option>
                <option value="audio">{t('exam.corpus.media.kind.audio')}</option>
              </SelectField>
              <TextField
                label={t('exam.corpus.media.source')}
                value={ref.source}
                onChange={(event) =>
                  onChange(updateMediaRef(draft, ref.id, { source: event.target.value }))
                }
              />
              <TextField
                label={t('exam.corpus.media.alt')}
                hint={ref.kind === 'image' ? t('exam.corpus.media.altRequired') : undefined}
                value={ref.alt}
                onChange={(event) =>
                  onChange(updateMediaRef(draft, ref.id, { alt: event.target.value }))
                }
              />
              <TextField
                label={t('exam.corpus.media.language')}
                value={ref.language}
                onChange={(event) =>
                  onChange(updateMediaRef(draft, ref.id, { language: event.target.value }))
                }
              />
            </div>
            <Button variant="ghost" onClick={() => onChange(removeMediaRef(draft, ref.id))}>
              {t('exam.corpus.media.remove')}
            </Button>
          </div>
        ))}
        <Button
          onClick={() =>
            onChange(
              addMediaRef(draft, {
                id: `m-${media.length + 1}`,
                kind: 'image',
                source: '',
                alt: '',
                language: draft.promptDirection === 'ltr' ? 'en' : 'ar',
              }),
            )
          }
        >
          {t('exam.corpus.media.add')}
        </Button>
      </Panel>

      <Panel className="space-y-3">
        <h3 className="text-sm font-semibold">{t('exam.corpus.provenance.title')}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            label={t('exam.corpus.provenance.source')}
            value={draft.provenance?.source ?? 'authored'}
            onChange={(event) =>
              onChange({
                ...draft,
                provenance: {
                  ...draft.provenance,
                  source: event.target.value as ExamQuestionSource,
                },
              })
            }
          >
            {SOURCES.map((source) => (
              <option key={source} value={source}>
                {t(provenanceLabelKey(source))}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('exam.corpus.provenance.ref')}
            value={draft.provenance?.ref ?? ''}
            onChange={(event) =>
              onChange({ ...draft, provenance: { ...draft.provenance, ref: event.target.value } })
            }
          />
        </div>
        <TextField
          label={t('exam.corpus.provenance.licenseNote')}
          hint={t('exam.corpus.provenance.reminder')}
          value={draft.provenance?.licenseNote ?? ''}
          onChange={(event) =>
            onChange({
              ...draft,
              provenance: { ...draft.provenance, licenseNote: event.target.value },
            })
          }
        />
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

/** The next free option id, so removing one never reuses a live id. */
function nextOptionId(draft: ExamQuestionDraft): string {
  if (draft.payload.kind !== 'choice') return 'a'
  const used = new Set(draft.payload.options.map((option) => option.id))
  for (let index = 0; index < 26; index++) {
    const id = String.fromCharCode(97 + index)
    if (!used.has(id)) return id
  }
  return `o-${used.size + 1}`
}
