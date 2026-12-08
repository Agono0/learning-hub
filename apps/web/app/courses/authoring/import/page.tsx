'use client'

/**
 * Authoring: check a pasted syllabus before anyone edits the course (?id=&lang=). It reads the paste
 * as an outline, says what it could not place and on which line, and compares it with the course as
 * it stands now - added, removed, renamed, moved, recounted.
 *
 * It writes nothing. The endpoint it calls applies nothing, and this page has no save button: the
 * point is to see the change before making it, not to make it from a textarea.
 */
import React, { Suspense, useCallback, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type { ImportFinding, OutlineDiff, ParsedOutline } from '@learning-hub/core/courses'
import { useIdParam } from '@/lib/use-id-param'
import { apiSend } from '@/lib/transport'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import '../../courses-lane-catalogs'

interface PreviewResponse {
  parsed: ParsedOutline
  findings: ImportFinding[]
  diff: OutlineDiff
  applies: false
}

const DIFF_KINDS = ['added', 'removed', 'renamed', 'moved', 'recounted'] as const

type ImportTranslator = ReturnType<typeof useAppTranslator>

/**
 * Words an import finding from its code (#7903), the same way the outline panel words its own. The
 * producer's `message` stays the fallback for a code this build does not know, and the line number
 * is not part of the sentence because the list prints it beside one. Each `t()` call is literal so
 * the surface catalogs record the keys.
 */
function importFindingText(finding: ImportFinding, t: ImportTranslator): string {
  const { params } = finding
  switch (finding.code) {
    case 'no_title':
      return t.t('l9.outline.import.finding.no_title')
    case 'no_modules':
      return t.t('l9.outline.import.finding.no_modules')
    case 'lesson_outside_module':
      return t.t('l9.outline.import.finding.lesson_outside_module', { title: params?.title ?? '' })
    case 'empty_lesson_title':
      return t.t('l9.outline.import.finding.empty_lesson_title')
    case 'unreadable_line':
      return t.t('l9.outline.import.finding.unreadable_line', { text: params?.text ?? '' })
    default:
      return finding.message
  }
}

function SyllabusImport() {
  const courseId = useIdParam()
  const search = useSearchParams()
  const stored = useStoredSetting<string>('language.locale')
  const lang = (search.get('lang') ?? stored) === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const [markdown, setMarkdown] = useState('')
  const [state, setState] = useState<'idle' | 'running' | 'error'>('idle')
  const [preview, setPreview] = useState<PreviewResponse | null>(null)

  const check = useCallback(async () => {
    if (courseId === null || markdown.trim() === '') return
    setState('running')
    try {
      const res = await apiSend<PreviewResponse>(
        `/api/curriculum/courses/${courseId}/outline/preview`,
        'POST',
        { markdown },
      )
      setPreview(res)
      setState('idle')
    } catch {
      setState('error')
    }
  }, [courseId, markdown])

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6" dir={t.dir}>
      <header className="space-y-1">
        <h1 className="text-xl font-semibold">{t.t('l9.outline.import.title')}</h1>
        <p className="text-sm text-tertiary">{t.t('l9.outline.import.lead')}</p>
      </header>

      {courseId === null ? (
        <p className="text-sm text-tertiary" data-testid="import-missing">
          {t.t('l9.outline.import.missing')}
        </p>
      ) : (
        <>
          <label className="block text-sm" htmlFor="syllabus-paste">
            {t.t('l9.outline.import.label')}
          </label>
          <textarea
            id="syllabus-paste"
            className="input h-64 w-full font-mono text-sm"
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
            placeholder={t.t('l9.outline.import.placeholder')}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={check}
              disabled={state === 'running' || markdown.trim() === ''}
              data-testid="import-check"
            >
              {t.t('l9.outline.import.check')}
            </Button>
            <span className="text-xs text-tertiary">
              {t.t('l9.outline.import.nothing-written')}
            </span>
          </div>
        </>
      )}

      {state === 'running' ? (
        <p className="text-sm text-tertiary" data-testid="import-running">
          {t.t('l9.outline.import.running')}
        </p>
      ) : null}

      {state === 'error' ? (
        <p className="text-sm text-secondary" data-testid="import-error">
          {t.t('l9.outline.import.error')}
        </p>
      ) : null}

      {preview ? (
        <div className="space-y-4">
          <section data-testid="import-parsed" className="space-y-1">
            <h2 className="text-sm font-medium">{t.t('l9.outline.import.parsed')}</h2>
            <p className="text-sm text-secondary">
              {t.t('l9.outline.import.parsed.counts', {
                modules: preview.parsed.modules.length ?? 0,
                lessons: preview.parsed.modules.reduce(
                  (sum, module) => sum + module.lessons.length,
                  0,
                ),
              })}
            </p>
            {preview.parsed.title ? (
              <p dir="auto" className="text-xs text-tertiary">
                {preview.parsed.title}
              </p>
            ) : null}
          </section>

          <section data-testid="import-findings" className="space-y-1">
            <h2 className="text-sm font-medium">{t.t('l9.outline.import.findings')}</h2>
            {preview.findings.length === 0 ? (
              <p className="text-sm text-tertiary" data-testid="import-findings-clean">
                {t.t('l9.outline.import.findings.clean')}
              </p>
            ) : (
              <ul className="space-y-1">
                {preview.findings.map((finding) => (
                  <li
                    key={`${finding.code}-${finding.line}`}
                    className="text-sm text-secondary"
                    data-testid={`import-finding-${finding.line}`}
                  >
                    <span className="text-xs uppercase text-tertiary">
                      {t.t('l9.outline.import.line', { line: String(finding.line) })}
                    </span>{' '}
                    {importFindingText(finding, t)}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section data-testid="import-diff" className="space-y-1">
            <h2 className="text-sm font-medium">{t.t('l9.outline.import.diff')}</h2>
            <p className="text-sm text-secondary" data-testid="import-diff-counts">
              {DIFF_KINDS.map((kind) =>
                t.t(`l9.outline.import.diff.${kind}`, {
                  count: preview.diff[kind],
                }),
              ).join(' · ')}
            </p>
            {preview.diff.changes.length === 0 ? (
              <p className="text-sm text-tertiary" data-testid="import-diff-none">
                {t.t('l9.outline.import.diff.none')}
              </p>
            ) : (
              <ul className="space-y-1">
                {preview.diff.changes.map((change, index) => (
                  <li
                    key={`${change.kind}-${change.module}-${change.lesson}-${index}`}
                    className="text-sm text-secondary"
                  >
                    <span className="text-xs uppercase text-tertiary">
                      {t.t(`l9.outline.import.change.${change.kind}`)}
                    </span>{' '}
                    {change.module} › {change.lesson} - {change.detail}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="text-xs text-tertiary">
            <Link className="underline" href={`/courses/authoring/outlines?lang=${lang}`}>
              {t.t('l9.outline.import.health-link')}
            </Link>
          </p>
        </div>
      ) : null}
    </div>
  )
}

export default function SyllabusImportPage() {
  return (
    <Suspense fallback={null}>
      <SyllabusImport />
    </Suspense>
  )
}
