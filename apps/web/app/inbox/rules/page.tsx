'use client'

/**
 * /inbox/rules — the inbox rules page (spec 17.25, RLS-001 and RLS-002). A rule files new captures
 * by one condition (source, contains word, has tag) with one action (add tag, file to course,
 * pin); no action deletes anything. Rules run in list order, the stop-on-first-match choice lives
 * here (device-local setting, also what the preview uses), conflicts are flagged before they bite,
 * and undo reverts exactly a rule's last run. Reads and writes go through /api/capture/rules.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ListPlus, RotateCcw, Trash2 } from 'lucide-react'
import {
  MAX_RULE_VALUE,
  MAX_RULES,
  RULES_PREVIEW_CAPTURES,
  type CaptureRule,
  type RuleActionType,
  type RuleConditionType,
  type RuleConflict,
} from '@learning-hub/core/capture/rules'
import { apiGet, apiSend } from '@/lib/transport'
import { readDeviceStorage } from '@/lib/device-storage'
import { useStoredSetting } from '@/lib/settings-store'
import { reportWriteFailure } from '@/lib/write-failure'
import {
  Button,
  Callout,
  EmptyState,
  PageHeader,
  SelectField,
  TextField,
  Toggle,
  useToast,
} from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../inbox-lane-catalogs'

interface PreviewHit {
  ruleId: string
  captureIndexes: number[]
}
interface PreviewCapture {
  index: number
  id: number
  text: string
  sourceTitle: string | null
}

/** The rounded glass surface the rest of the hub uses, with its dark-mode counterpart. */
const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

const CONDITION_TYPES: RuleConditionType[] = ['source', 'contains', 'has-tag']
/** Device-local key for the stop-on-first-match preview choice. */
const STOP_KEY = 'l6.capture.rules.stopOnFirstMatch'
const ACTION_TYPES: RuleActionType[] = ['add-tag', 'file-to-course', 'pin']

export default function InboxRulesPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const { toast } = useToast()
  const qc = useQueryClient()

  // The rule text: one row per rule, "when <condition> then <action>".
  const conditionText = (r: CaptureRule) => {
    const label =
      r.condition.type === 'source'
        ? t('l6.rules.whenSource')
        : r.condition.type === 'has-tag'
          ? t('l6.rules.whenHasTag')
          : t('l6.rules.whenContains')
    return `${label} "${r.condition.value}"`
  }
  const actionText = (r: CaptureRule) => {
    if (r.action.type === 'pin') return t('l6.rules.thenPin')
    const label =
      r.action.type === 'add-tag' ? t('l6.rules.thenAddTag') : t('l6.rules.thenFileToCourse')
    return `${label} "${r.action.value}"`
  }

  const rulesQuery = useQuery({
    queryKey: ['capture-rules'],
    queryFn: () =>
      apiGet<{ rules: CaptureRule[]; conflicts: RuleConflict[] }>('/api/capture/rules'),
  })
  const rules = rulesQuery.data?.rules ?? []
  const conflicts = rulesQuery.data?.conflicts ?? []
  const conflictedIds = new Set(conflicts.flatMap((c) => c.ruleIds))

  const [conditionType, setConditionType] = useState<RuleConditionType>('contains')
  const [conditionValue, setConditionValue] = useState('')
  const [actionType, setActionType] = useState<RuleActionType>('add-tag')
  const [actionValue, setActionValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  const errorText = (code: string) =>
    code === 'empty-value'
      ? t('l6.rules.errEmpty')
      : code === 'value-too-long'
        ? t('l6.rules.errTooLong', { max: MAX_RULE_VALUE })
        : code === 'duplicate'
          ? t('l6.rules.errDuplicate')
          : code === 'limit'
            ? t('l6.rules.errLimit', { limit: MAX_RULES })
            : t('l6.rules.errGeneric')

  const refresh = () => void qc.invalidateQueries({ queryKey: ['capture-rules'] })

  const add = useMutation({
    mutationFn: () =>
      apiSend('/api/capture/rules', 'POST', {
        condition: { type: conditionType, value: conditionValue },
        action: { type: actionType, value: actionType === 'pin' ? '' : actionValue },
      }),
    onSuccess: () => {
      setConditionValue('')
      setActionValue('')
      setError(null)
      refresh()
    },
    onError: (e) => setError(errorText(e instanceof Error ? e.message : '')),
  })

  const toggle = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.rule'),
    mutationFn: (input: { ruleKey: string; enabled: boolean }) =>
      apiSend('/api/capture/rules', 'PATCH', input),
    onSuccess: refresh,
  })

  const remove = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.rule'),
    mutationFn: (ruleKey: string) => apiSend('/api/capture/rules', 'DELETE', { ruleKey }),
    onSuccess: refresh,
  })

  const undo = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.rule'),
    mutationFn: (ruleKey: string) =>
      apiSend<{ ok: true; reverted: number }>('/api/capture/rules/undo', 'POST', { ruleKey }),
    onSuccess: (r) => {
      toast({
        title: r.reverted > 0 ? t('l6.rules.undoDone', { n: r.reverted }) : t('l6.rules.undoEmpty'),
      })
      refresh()
    },
  })

  // The stop-on-first-match choice (RLS-001 rule 4) is device-local today; the preview honors it.
  // It stays a plain device preference instead of a registered setting so this lane needs no
  // shared settings-registry edit; the value only decides how the preview reads a capture.
  const [stop, setStop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return readDeviceStorage(STOP_KEY) === '1'
  })
  const rememberStop = (next: boolean) => {
    setStop(next)
    try {
      window.localStorage.setItem(STOP_KEY, next ? '1' : '0')
    } catch {
      // Storage can be full or blocked; the choice still applies for this visit.
    }
  }

  // A question, not a change: this asked the server what the rules would catch and, when the read
  // failed, told the person their rule change had failed (#3132). A query with `enabled: false`,
  // fired by refetch(), keeps a failed read out of the write-failure channel and lets the preview
  // area say the preview did not load.
  const preview = useQuery({
    queryKey: ['capture-rules-preview', stop],
    queryFn: () =>
      apiGet<{ preview: PreviewHit[]; captures: PreviewCapture[] }>(
        `/api/capture/rules/preview?stopOnFirstMatch=${stop ? '1' : '0'}`,
      ),
    enabled: false,
  })

  return (
    <div dir={dir} className="mx-auto max-w-2xl space-y-4 p-4">
      <PageHeader title={t('l6.rules.title')} subtitle={t('l6.rules.subtitle')} />

      {conflicts.length > 0 && <Callout tone="warning">{t('l6.rules.conflict')}</Callout>}

      {rulesQuery.isLoading ? (
        <p role="status" className="text-sm text-tertiary">
          {t('l6.rules.loading')}
        </p>
      ) : rulesQuery.isError ? (
        // A failed read is its own state: never show "no rules yet" for rules we could not load.
        <Callout tone="danger">
          <span>{t('l6.rules.loadError')}</span>{' '}
          <Button variant="ghost" type="button" onClick={() => void rulesQuery.refetch()}>
            {t('l6.rules.retry')}
          </Button>
        </Callout>
      ) : rules.length === 0 ? (
        <EmptyState title={t('l6.rules.empty')} />
      ) : (
        <ul data-testid="rules-list" className="m-0 list-none space-y-2 p-0">
          {rules.map((r) => (
            <li key={r.id} className={`flex flex-wrap items-center gap-2 p-3 ${GLASS}`}>
              <div className="min-w-0 flex-1">
                <p className={`text-sm ${r.enabled ? '' : 'opacity-60'}`}>
                  {conditionText(r)} → {actionText(r)}
                </p>
                {conflictedIds.has(r.id) && (
                  <p className="text-xs text-status-warning-text">{t('l6.rules.conflict')}</p>
                )}
              </div>
              <Toggle
                label={t('l6.rules.enabled')}
                checked={r.enabled}
                onChange={(enabled) => toggle.mutate({ ruleKey: r.id, enabled })}
              />
              <Button
                variant="ghost"
                aria-label={t('l6.rules.undo')}
                onClick={() => undo.mutate(r.id)}
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
              </Button>
              <Button
                variant="ghost"
                className="text-rose-500"
                aria-label={t('l6.rules.delete')}
                onClick={() => remove.mutate(r.id)}
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form
        className={`space-y-3 p-4 ${GLASS}`}
        onSubmit={(e) => {
          e.preventDefault()
          add.mutate()
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            label={t('l6.rules.conditionLabel')}
            value={conditionType}
            onChange={(e) => setConditionType(e.target.value as RuleConditionType)}
          >
            {CONDITION_TYPES.map((c) => (
              <option key={c} value={c}>
                {c === 'source'
                  ? t('l6.rules.whenSource')
                  : c === 'has-tag'
                    ? t('l6.rules.whenHasTag')
                    : t('l6.rules.whenContains')}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('l6.rules.conditionValue')}
            dir="auto"
            value={conditionValue}
            onChange={(e) => setConditionValue(e.target.value)}
          />
          <SelectField
            label={t('l6.rules.actionLabel')}
            value={actionType}
            onChange={(e) => setActionType(e.target.value as RuleActionType)}
          >
            {ACTION_TYPES.map((a) => (
              <option key={a} value={a}>
                {a === 'add-tag'
                  ? t('l6.rules.thenAddTag')
                  : a === 'pin'
                    ? t('l6.rules.thenPin')
                    : t('l6.rules.thenFileToCourse')}
              </option>
            ))}
          </SelectField>
          {actionType !== 'pin' && (
            <TextField
              label={t('l6.rules.actionValue')}
              dir="auto"
              value={actionValue}
              onChange={(e) => setActionValue(e.target.value)}
            />
          )}
        </div>
        {error && (
          <p dir="auto" role="alert" className="text-xs text-danger-text">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={add.isPending}>
            <ListPlus className="h-4 w-4" aria-hidden /> {t('l6.rules.add')}
          </Button>
          <Toggle label={t('l6.rules.stopOnFirst')} checked={stop} onChange={rememberStop} />
          <Button
            variant="ghost"
            type="button"
            disabled={preview.isFetching}
            onClick={() => void preview.refetch()}
          >
            {t('l6.rules.preview', { count: RULES_PREVIEW_CAPTURES })}
          </Button>
        </div>
      </form>

      {preview.error !== null && (
        <Callout tone="danger">
          <span>{t('l6.rules.loadError')}</span>{' '}
          <Button variant="ghost" type="button" onClick={() => void preview.refetch()}>
            {t('l6.rules.retry')}
          </Button>
        </Callout>
      )}

      {preview.data && (
        <section data-testid="rules-preview" className={`p-4 ${GLASS}`}>
          {preview.data.preview.length === 0 ? (
            <p className="text-sm text-tertiary">
              {t('l6.rules.previewNone', { count: RULES_PREVIEW_CAPTURES })}
            </p>
          ) : (
            <ul className="m-0 list-none space-y-2 p-0">
              {preview.data.preview.map((hit) => {
                const rule = rules.find((r) => r.id === hit.ruleId)
                return (
                  <li key={hit.ruleId} className="text-sm">
                    <span className="font-medium">
                      {rule ? `${conditionText(rule)} → ${actionText(rule)}` : hit.ruleId}
                    </span>{' '}
                    <span className="text-tertiary">
                      {t('l6.rules.previewHit', { n: hit.captureIndexes.length })}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
