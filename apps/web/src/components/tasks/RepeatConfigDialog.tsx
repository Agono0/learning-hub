'use client'

/**
 * Repeat-config dialog (S3-47) — create/edit a task repetition rule over
 * /api/tasks-repeat-cfgs: cycle (d/w/m/y), interval, start/end, skip dates,
 * re-anchor mode, and the user-facing title (migration 034 persists it).
 *
 * Validation mirrors the handler boundary (zod shapes from core
 * `repeatCfgSchema` semantics): interval ≥ 1, end ≥ start, skip dates are
 * day-keys. Pure helpers exported for tests.
 */
import React, { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiSend } from '@/lib/transport'
import { Button, SelectField, Sheet, TextField } from '@/ui'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { useTasksText } from './use-tasks-text'
import { formatDayKey } from './format-day'
import './tasks-lane-catalogs'
import { useAppTranslator } from '@/lib/use-app-translator'

/** One repeat-config row as the handlers return it. */
export interface RepeatCfgRow {
  id: number
  title: string | null
  cycle: 'd' | 'w' | 'm' | 'y'
  interval: number
  startDate: string
  endDate: string | null
  skipDates: string[]
  reAnchor: 'scheduled' | 'completion' | 'postponed'
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** Draft state of the dialog (strings — inputs validate on save). */
export interface RepeatCfgDraft {
  title: string
  cycle: RepeatCfgRow['cycle']
  interval: string
  startDate: string
  endDate: string
  skipDates: string[]
  reAnchor: RepeatCfgRow['reAnchor']
}

export function draftFromCfg(cfg: RepeatCfgRow | null, today: string): RepeatCfgDraft {
  const t = useAppTranslator()
  return {
    title: cfg?.title ?? '',
    cycle: cfg?.cycle ?? 'w',
    interval: String(cfg?.interval ?? 1),
    startDate: cfg?.startDate ?? today,
    endDate: cfg?.endDate ?? '',
    skipDates: cfg?.skipDates ?? [],
    reAnchor: cfg?.reAnchor ?? 'completion',
  }
}

/**
 * Validate a draft → field errors as catalog keys (empty string = valid). Empty end = no end.
 * The keys, not the prose, so the dialog says them in the reader's language.
 */
/** The range the dialog accepts, and the numbers its message states. */
export const REPEAT_INTERVAL_MIN = 1
export const REPEAT_INTERVAL_MAX = 999

export function validateRepeatDraft(draft: RepeatCfgDraft): {
  interval: string
  startDate: string
  endDate: string
} {
  const intervalNum = Number(draft.interval)
  const interval =
    Number.isInteger(intervalNum) &&
    intervalNum >= REPEAT_INTERVAL_MIN &&
    intervalNum <= REPEAT_INTERVAL_MAX
      ? ''
      : 'taskspanels.repeat-err-interval'
  const startDate = DAY_RE.test(draft.startDate) ? '' : 'taskspanels.repeat-err-start'
  let endDate = ''
  if (draft.endDate !== '') {
    if (!DAY_RE.test(draft.endDate)) endDate = 'taskspanels.repeat-err-end-format'
    else if (draft.endDate < draft.startDate) endDate = 'taskspanels.repeat-err-end-order'
  }
  return { interval, startDate, endDate }
}

export interface RepeatConfigDialogProps {
  /** Existing config to edit, or null to create one. */
  cfg: RepeatCfgRow | null
  open: boolean
  onClose: () => void
  /** Called with the saved row (parent links the task's repeatCfgId). */
  onSaved: (cfg: RepeatCfgRow) => void
  /** Today's day-key (client clock — anchors new rules). */
  today: string
}

export function RepeatConfigDialog({
  cfg,
  open,
  onClose,
  onSaved,
  today,
}: RepeatConfigDialogProps) {
  const qc = useQueryClient()
  const { t, locale, numerals } = useTasksText()
  const [draft, setDraft] = useState<RepeatCfgDraft>(() => draftFromCfg(cfg, today))
  const [skipInput, setSkipInput] = useState('')

  // Re-seed the draft when a different cfg opens.
  useEffect(() => {
    if (open) setDraft(draftFromCfg(cfg, today))
  }, [cfg, open, today])

  const patch = (partial: Partial<RepeatCfgDraft>) => setDraft((d) => ({ ...d, ...partial }))
  const errors = validateRepeatDraft(draft)
  const valid = errors.interval === '' && errors.startDate === '' && errors.endDate === ''

  const save = useMutation({
    onError: (err) => reportWriteFailure(err, 'your repeat setting'),
    mutationFn: (d: RepeatCfgDraft) => {
      const body = {
        title: d.title.trim() === '' ? null : d.title.trim(),
        cycle: d.cycle,
        interval: Number(d.interval),
        startDate: d.startDate,
        endDate: d.endDate === '' ? null : d.endDate,
        skipDates: d.skipDates,
        reAnchor: d.reAnchor,
      }
      return cfg !== null
        ? apiSend<{ repeatCfg: RepeatCfgRow }>(`/api/tasks-repeat-cfgs/${cfg.id}`, 'PATCH', body)
        : apiSend<{ repeatCfg: RepeatCfgRow }>('/api/tasks-repeat-cfgs', 'POST', body)
    },
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['tasks-repeat-cfgs'] })
      onSaved(res.repeatCfg)
      onClose()
    },
  })

  const addSkipDate = () => {
    const v = skipInput.trim()
    if (v === '' || !DAY_RE.test(v) || draft.skipDates.includes(v)) return
    patch({ skipDates: [...draft.skipDates, v].sort() })
    setSkipInput('')
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={cfg === null ? t('taskspanels.repeat-new-title') : t('taskspanels.repeat-edit-title')}
      footer={
        <div className="flex gap-2">
          <Button
            variant="primary"
            className="flex-1 text-xs"
            disabled={!valid || save.isPending}
            onClick={() => save.mutate(draft)}
          >
            {cfg === null ? t('taskspanels.repeat-create') : t('taskspanels.repeat-save')}
          </Button>
          <Button variant="ghost" className="text-xs" onClick={onClose}>
            {t('taskspanels.repeat-cancel')}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <TextField
          label={t('taskspanels.repeat-name-label')}
          value={draft.title}
          onChange={(e) => patch({ title: e.target.value })}
          placeholder={t('taskspanels.repeat-name-placeholder')}
        />
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label={t('taskspanels.repeat-cycle')}
            value={draft.cycle}
            onChange={(e) => patch({ cycle: e.target.value as RepeatCfgRow['cycle'] })}
          >
            <option value="d">{t('taskspanels.repeat-cycle-d')}</option>
            <option value="w">{t('taskspanels.repeat-cycle-w')}</option>
            <option value="m">{t('taskspanels.repeat-cycle-m')}</option>
            <option value="y">{t('taskspanels.repeat-cycle-y')}</option>
          </SelectField>
          <TextField
            label={t('taskspanels.repeat-every')}
            type="number"
            min={1}
            max={999}
            value={draft.interval}
            onChange={(e) => patch({ interval: e.target.value })}
            error={
                errors.interval === ''
                  ? undefined
                  : t(errors.interval, { min: REPEAT_INTERVAL_MIN, max: REPEAT_INTERVAL_MAX })
              }
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label={t('taskspanels.repeat-start')}
            type="date"
            value={draft.startDate}
            onChange={(e) => patch({ startDate: e.target.value })}
            error={errors.startDate === '' ? undefined : t(errors.startDate)}
          />
          <TextField
            label={t('taskspanels.repeat-end')}
            type="date"
            value={draft.endDate}
            onChange={(e) => patch({ endDate: e.target.value })}
            error={errors.endDate === '' ? undefined : t(errors.endDate)}
          />
        </div>
        <SelectField
          label={t('taskspanels.repeat-anchor')}
          value={draft.reAnchor}
          onChange={(e) => patch({ reAnchor: e.target.value as RepeatCfgRow['reAnchor'] })}
        >
          <option value="completion">{t('taskspanels.repeat-anchor-completion')}</option>
          <option value="scheduled">{t('taskspanels.repeat-anchor-scheduled')}</option>
          <option value="postponed">{t('taskspanels.repeat-anchor-postponed')}</option>
        </SelectField>
        <div className="space-y-1.5">
          <p className="label">{t('taskspanels.repeat-skip')}</p>
          <div className="flex gap-2">
            <input
              type="date"
              className="input h-9 flex-1"
              value={skipInput}
              onChange={(e) => setSkipInput(e.target.value)}
              aria-label={t('taskspanels.repeat-skip-add-label')}
              aria-label={t('taskspanels.skipDate.add.aria')}
            />
            <Button variant="ghost" className="text-xs" onClick={addSkipDate}>
              {t('taskspanels.addbar-add')}
            </Button>
          </div>
          {draft.skipDates.length === 0 ? (
            <p className="text-xs text-tertiary">{t('taskspanels.repeat-skip-none')}</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {draft.skipDates.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1 rounded border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) px-2 py-0.5 text-xs text-secondary"
                >
                  {formatDayKey(d, locale, numerals)}
                  <button
                    type="button"
                    aria-label={t('taskspanels.repeat-skip-remove', {
                      date: formatDayKey(d, locale, numerals),
                    })}
                    className="text-tertiary hover:text-danger-text"
                    onClick={() => patch({ skipDates: draft.skipDates.filter((x) => x !== d) })}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
        {save.isError && (
          <p className="text-xs text-danger-text" role="alert">
            {writeFailureText(save.error, 'failure.what.change')}
          </p>
        )}
      </div>
    </Sheet>
  )
}
