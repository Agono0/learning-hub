'use client'

import React from 'react'

/**
 * The three panels of the New course page, split out of `page.tsx` so each can be rendered on its own.
 *
 *  1. Describe what you want to learn (only the topic is required).
 *  2. Copy the generated prompt into ChatGPT / Claude / Gemini / any AI.
 *  3. Paste the reply (or drop a .json / .yaml / .md file).
 *  4. Review: a preview, plain-language errors with fixes, auto-repairs.
 *  5. Import, or re-import an improved version (progress is kept).
 *
 * The rules (limits, serialization, estimates, the import destination) live in
 * `@learning-hub/core/course-new-page`; this file is presentation and the browser calls.
 */
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Check, ClipboardCopy, FileUp, Sparkles, Wand2 } from 'lucide-react'
import {
  COURSE_FILE_ACCEPT,
  IMPORT_ERRORS_SHOWN,
  IMPORT_FIXES_SHOWN,
  estimateDisplay,
  exerciseTypeCount,
  importDestination,
  importSourceProblem,
  isCourseFileName,
  promptProblems,
  serverDetailMessages,
  windowed,
  type PromptProblem,
} from '@learning-hub/core/course-new-page'
import {
  curriculumApi,
  curriculumKeys,
  type ImportResponse,
  type PromptRequest,
} from '@/lib/curriculum-api'
import { copyText, readCapabilities } from '@/lib/clipboard'
import { HubApiError } from '@/lib/transport'
import { Badge, Button, Callout, Panel, SelectField, StatCard, TextArea, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { reportWriteFailure } from '@/lib/write-failure'
import './new-course-lane-catalogs'

/** How long the copy button says "Copied" before it goes back (CCI-103 rule 2). */
export const COPIED_MS = 2000

type Translate = ReturnType<typeof useAppTranslator>['t']

const FIELD_LABEL: Record<string, string> = {
  topic: 'l51.courseNew.field.topic',
  currentLevel: 'l51.courseNew.field.level',
  goal: 'l51.courseNew.field.goal',
  language: 'l51.courseNew.field.language',
  style: 'l51.courseNew.field.style',
}

/** The bounds the hours field accepts. The input and the message read the same numbers. */
export const HOURS_PER_WEEK_MIN = 0.5
export const HOURS_PER_WEEK_MAX = 80
/** The bounds the weeks field accepts, same rule. */
export const WEEKS_MIN = 1
export const WEEKS_MAX = 104

/** One problem found before the request, in the reader's language. */
export function problemText(t: Translate, p: PromptProblem): string {
  switch (p.field) {
    case 'topic':
      return p.code === 'tooShort'
        ? t('l51.courseNew.problem.topicShort', { limit: p.limit ?? 2 })
        : p.code === 'tooLong'
          ? t('l51.courseNew.problem.tooLong', { field: t(FIELD_LABEL.topic), limit: p.limit ?? 0 })
          : t('l51.courseNew.problem.topicRequired')
    case 'hoursPerWeek':
      return t('l51.courseNew.problem.hours', { min: HOURS_PER_WEEK_MIN, max: HOURS_PER_WEEK_MAX })
    case 'weeks':
      return t('l51.courseNew.problem.weeks', { min: WEEKS_MIN, max: WEEKS_MAX })
    default:
      return t('l51.courseNew.problem.tooLong', {
        field: t(FIELD_LABEL[p.field] ?? FIELD_LABEL.topic),
        limit: p.limit ?? 0,
      })
  }
}

function StepBadge({ n }: { n: number }) {
  return (
    <span className="grid h-6 w-6 place-items-center rounded-full bg-indigo-600 text-xs text-white">
      {n}
    </span>
  )
}

/** Step 1 and 2: describe the learner, get the prompt, copy it. */
export function PromptBuilder() {
  const { t } = useAppTranslator()
  const [form, setForm] = useState<PromptRequest>({
    topic: '',
    hoursPerWeek: 4,
    weeks: 4,
    projects: true,
    format: 'json',
  })
  const [prompt, setPrompt] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [copyFallback, setCopyFallback] = useState(false)
  const [serverMessages, setServerMessages] = useState<string[]>([])
  const promptRef = useRef<HTMLTextAreaElement | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const problems = promptProblems(form)
  // An empty topic is the starting state, not a mistake: the disabled button says enough.
  const shown = problems.filter((p) => !(p.field === 'topic' && p.code === 'required'))

  const build = useMutation({
    mutationFn: () => curriculumApi.prompt(form),
    onMutate: () => setServerMessages([]),
    onSuccess: setPrompt,
    onError: (err) => {
      reportWriteFailure(err, 'failure.what.course')
      if (err instanceof HubApiError) setServerMessages(serverDetailMessages(err.detail))
    },
  })
  const set = <K extends keyof PromptRequest>(key: K, value: PromptRequest[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setPrompt(null)
    setCopied(false)
    setCopyFallback(false)
    setServerMessages([])
  }

  const copy = async () => {
    if (!prompt) return
    const clip = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    const outcome = await copyText(prompt, 'ordinary', {
      capabilities: readCapabilities(),
      writeText: clip ? (text) => clip.writeText(text) : undefined,
    })
    if (outcome.wrote === 'none') {
      // No silent failure: select the text so the reader can copy it by hand.
      setCopyFallback(true)
      promptRef.current?.focus()
      promptRef.current?.select()
      return
    }
    setCopyFallback(false)
    setCopied(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), COPIED_MS)
  }

  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          <StepBadge n={1} /> {t('l51.courseNew.step1.title')}
        </span>
      }
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (problems.length === 0) build.mutate()
        }}
      >
        <TextField
          label={t('l51.courseNew.field.topic')}
          required
          placeholder={t('l51.courseNew.field.topicPlaceholder')}
          value={form.topic}
          onChange={(e) => set('topic', e.target.value)}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label={t('l51.courseNew.field.level')}
            placeholder={t('l51.courseNew.field.levelPlaceholder')}
            value={form.currentLevel ?? ''}
            onChange={(e) => set('currentLevel', e.target.value)}
          />
          <TextField
            label={t('l51.courseNew.field.goal')}
            placeholder={t('l51.courseNew.field.goalPlaceholder')}
            value={form.goal ?? ''}
            onChange={(e) => set('goal', e.target.value)}
          />
          <TextField
            label={t('l51.courseNew.field.hours')}
            type="number"
            min={HOURS_PER_WEEK_MIN}
            max={HOURS_PER_WEEK_MAX}
            step={0.5}
            value={form.hoursPerWeek ?? ''}
            onChange={(e) =>
              set('hoursPerWeek', e.target.value ? Number(e.target.value) : undefined)
            }
          />
          <TextField
            label={t('l51.courseNew.field.weeks')}
            type="number"
            min={WEEKS_MIN}
            max={WEEKS_MAX}
            value={form.weeks ?? ''}
            onChange={(e) => set('weeks', e.target.value ? Number(e.target.value) : undefined)}
          />
          <TextField
            label={t('l51.courseNew.field.language')}
            placeholder={t('l51.courseNew.field.languagePlaceholder')}
            value={form.language ?? ''}
            onChange={(e) => set('language', e.target.value)}
          />
          <SelectField
            label={t('l51.courseNew.field.format')}
            hint={t('l51.courseNew.field.formatHint')}
            value={form.format}
            onChange={(e) => set('format', e.target.value as PromptRequest['format'])}
          >
            <option value="json">JSON</option>
            <option value="yaml">YAML</option>
            <option value="markdown">Markdown</option>
          </SelectField>
        </div>
        <TextField
          label={t('l51.courseNew.field.style')}
          placeholder={t('l51.courseNew.field.stylePlaceholder')}
          value={form.style ?? ''}
          onChange={(e) => set('style', e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={form.projects !== false}
            onChange={(e) => set('projects', e.target.checked)}
          />
          {t('l51.courseNew.field.projects')}
        </label>
        {shown.length > 0 && (
          <ul className="space-y-1 text-sm text-status-danger-text" role="alert">
            {shown.map((p) => (
              <li key={`${p.field}-${p.code}`}>{problemText(t, p)}</li>
            ))}
          </ul>
        )}
        {serverMessages.length > 0 && (
          <Callout tone="danger" title={t('l51.courseNew.problem.serverTitle')}>
            <ul className="mt-1 space-y-1">
              {serverMessages.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </Callout>
        )}
        <Button
          type="submit"
          icon={<Wand2 className="h-4 w-4" />}
          loading={build.isPending}
          disabled={problems.length > 0}
        >
          {t('l51.courseNew.build')}
        </Button>
      </form>

      {prompt && (
        <div className="space-y-2 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <StepBadge n={2} /> {t('l51.courseNew.step2.title')}
            </span>
            <Button
              variant={copied ? 'ghost' : 'primary'}
              icon={copied ? <Check className="h-4 w-4" /> : <ClipboardCopy className="h-4 w-4" />}
              onClick={() => void copy()}
            >
              {copied ? t('l51.courseNew.copy.done') : t('l51.courseNew.copy.button')}
            </Button>
          </div>
          <textarea
            ref={promptRef}
            readOnly
            aria-label={t('l51.courseNew.prompt.label')}
            className="input h-40 font-mono text-xs leading-5"
            value={prompt}
          />
          {copyFallback && (
            <p role="status" className="text-xs text-status-warning-text">
              {t('l51.courseNew.copy.manual')}
            </p>
          )}
          <p className="text-xs text-tertiary">{t('l51.courseNew.prompt.hint')}</p>
        </div>
      )}
    </Panel>
  )
}

/** The failure list: at most {@link IMPORT_ERRORS_SHOWN} entries, then how many were left out. */
export function ImportErrors({ checked }: { checked: ImportResponse & { ok: false } }) {
  const { t } = useAppTranslator()
  const { shown, hidden } = windowed(checked.errors, IMPORT_ERRORS_SHOWN)
  return (
    <Callout
      tone="danger"
      title={t('l51.courseNew.errors.title', {
        count: checked.errors.length,
        kind: checked.format.toUpperCase(),
      })}
    >
      <ul className="mt-1 space-y-1">
        {shown.map((e, i) => (
          <li key={i}>
            {e.path && (
              <code dir="ltr" className="me-1 text-xs">
                {e.path}
              </code>
            )}
            {e.message}
            {e.hint && <span className="block text-xs opacity-80">→ {e.hint}</span>}
          </li>
        ))}
        {hidden > 0 && (
          <li className="text-xs">{t('l51.courseNew.errors.more', { count: hidden })}</li>
        )}
      </ul>
      <p className="mt-2 text-xs">{t('l51.courseNew.errors.tip')}</p>
    </Callout>
  )
}

/**
 * Validated-course preview, shown after a successful dry run. The preview rows and stat cards rise in
 * with a capped GSAP stagger when the block appears; their container carries no framer animation of
 * its own (one animation owner per element).
 */
export function CheckedPreview({
  checked,
  doImport,
}: {
  checked: ImportResponse & { ok: true }
  doImport: { isPending: boolean; mutate: () => void }
}) {
  const { t } = useAppTranslator()
  const revealRef = useGsapReveal<HTMLDivElement>()
  const { preview } = checked
  const estimate = estimateDisplay(preview.stats.estMinutes)
  return (
    <div
      ref={revealRef}
      className="space-y-3 border-t border-neutral-200 pt-3 dark:border-(--hub-border)"
    >
      <div className="flex items-start gap-3">
        <span className="text-3xl" aria-hidden>
          {preview.emoji ?? '📘'}
        </span>
        <div className="min-w-0">
          <div dir="auto" className="font-semibold">
            {preview.title}
          </div>
          {preview.subtitle && (
            <div dir="auto" className="text-sm text-tertiary">
              {preview.subtitle}
            </div>
          )}
          <div className="mt-1 flex flex-wrap gap-1">
            {preview.level && <Badge>{preview.level}</Badge>}
            {preview.track && <Badge>{preview.track}</Badge>}
            {preview.updatesExisting && (
              <Badge tone="warning">{t('l51.courseNew.preview.updatesExisting')}</Badge>
            )}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard
          label={t('l51.courseNew.stat.lessons')}
          value={preview.stats.lessons}
          variant="standard"
        />
        <StatCard
          label={t('l51.courseNew.stat.exercises')}
          value={preview.stats.exercises}
          hint={t('l51.courseNew.stat.types', {
            count: exerciseTypeCount(preview.stats.exerciseTypes),
          })}
          variant="standard"
        />
        <StatCard
          label={t('l51.courseNew.stat.projects')}
          value={preview.stats.projects}
          variant="standard"
        />
        <StatCard
          label={t('l51.courseNew.stat.time')}
          value={
            estimate
              ? t(
                  estimate.unit === 'minutes'
                    ? 'l51.courseNew.stat.minutes'
                    : 'l51.courseNew.stat.hours',
                  { count: estimate.value },
                )
              : '—'
          }
          variant="standard"
        />
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">{t('l51.courseNew.outline.title')}</summary>
        <ol className="mt-2 list-decimal space-y-1 ps-5">
          {preview.outline.map((m, i) => (
            <li key={i}>
              <span dir="auto">{m.title}</span>{' '}
              <span className="text-xs text-tertiary">
                ({t('l51.courseNew.outline.lessons', { count: m.lessons.length })})
              </span>
            </li>
          ))}
        </ol>
      </details>
      {checked.warnings.length > 0 && (
        <details className="text-sm">
          <summary className="flex cursor-pointer items-center gap-1 text-status-warning-text dark:text-status-warning-text">
            <AlertTriangle className="h-4 w-4" />{' '}
            {t('l51.courseNew.warnings.summary', { count: checked.warnings.length })}
          </summary>
          <ul className="mt-2 space-y-1 text-xs">
            {checked.warnings.map((w, i) => (
              <li key={i}>
                <code dir="ltr">{w.path}</code> {w.message}
                {w.hint ? ` · ${w.hint}` : ''}
              </li>
            ))}
          </ul>
        </details>
      )}
      {checked.fixes.length > 0 && (
        <details className="text-xs text-tertiary">
          <summary className="cursor-pointer">
            {t('l51.courseNew.fixes.summary', { count: checked.fixes.length })}
          </summary>
          <ul className="mt-1 space-y-0.5">
            {windowed(checked.fixes, IMPORT_FIXES_SHOWN).shown.map((f, i) => (
              <li key={i}>
                {f.path && <code dir="ltr">{f.path}</code>} {f.message}
              </li>
            ))}
          </ul>
        </details>
      )}
      <Button
        icon={<Sparkles className="h-4 w-4" />}
        loading={doImport.isPending}
        onClick={() => doImport.mutate()}
      >
        {preview.updatesExisting
          ? t('l51.courseNew.action.update')
          : t('l51.courseNew.action.import')}
      </Button>
    </div>
  )
}

/** Step 3 to 5: paste or drop, check (dry run), import. */
export function ImportPanel({ step }: { step?: number }) {
  const { t } = useAppTranslator()
  const router = useRouter()
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [text, setText] = useState('')
  const [filename, setFilename] = useState<string | undefined>()
  const [checked, setChecked] = useState<ImportResponse | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const problem = importSourceProblem(text)

  const check = useMutation({
    mutationFn: () => curriculumApi.importText({ text, filename, dryRun: true }),
    onMutate: () => setNotice(null),
    onSuccess: setChecked,
    onError: (err) => reportWriteFailure(err, 'failure.what.course'),
  })
  const doImport = useMutation({
    mutationFn: () => curriculumApi.importText({ text, filename }),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: curriculumKeys.all })
      const where = importDestination(r)
      if (where.kind === 'open') router.push(where.path)
      else if (where.kind === 'no-report') setNotice(t('l51.courseNew.import.noReport'))
    },
    onError: (err) => reportWriteFailure(err, 'failure.what.course'),
  })

  const loadFile = async (file: File) => {
    if (!isCourseFileName(file.name)) {
      setNotice(t('l51.courseNew.import.unsupported', { name: file.name }))
      return
    }
    try {
      setText(await file.text())
    } catch (err) {
      reportWriteFailure(err, 'failure.what.course')
      return
    }
    setFilename(file.name)
    setChecked(null)
    setNotice(null)
  }

  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          {step ? <StepBadge n={step} /> : null}
          {t('l51.courseNew.import.title')}
        </span>
      }
    >
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const file = e.dataTransfer.files[0]
          if (file) void loadFile(file)
        }}
      >
        <TextArea
          label={t('l51.courseNew.import.label')}
          hint={
            filename
              ? t('l51.courseNew.import.loaded', { name: filename })
              : t('l51.courseNew.import.hint')
          }
          className="[&_textarea]:h-48 [&_textarea]:font-mono [&_textarea]:text-xs"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setFilename(undefined)
            setChecked(null)
            setNotice(null)
          }}
        />
      </div>
      {problem === 'tooLarge' && (
        <p role="alert" className="text-sm text-status-danger-text">
          {t('l51.courseNew.import.tooLarge')}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-status-warning-text">
          {notice}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => check.mutate()}
          loading={check.isPending}
          disabled={problem !== null}
        >
          {t('l51.courseNew.import.check')}
        </Button>
        <Button
          variant="ghost"
          icon={<FileUp className="h-4 w-4" />}
          onClick={() => fileRef.current?.click()}
        >
          {t('l51.courseNew.import.chooseFile')}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept={COURSE_FILE_ACCEPT}
          className="hidden"
          data-testid="course-file-input"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void loadFile(file)
            e.target.value = ''
          }}
        />
      </div>

      {checked && !checked.ok && <ImportErrors checked={checked} />}
      {checked?.ok && <CheckedPreview checked={checked} doImport={doImport} />}
    </Panel>
  )
}
