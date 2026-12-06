'use client'

/**
 * Diagnostics > Direction audit (LAN-003, REL-706). Paste a class list or a piece of component
 * source and see every physical-direction utility in it (a left margin, a left offset, left-aligned
 * text, a right border)
 * with its line and column, the logical utility that replaces it, and the source rewritten with
 * those replacements. An Arabic screen mirrors only through logical utilities, so this is the check
 * to run on a snippet before it goes into a screen.
 *
 * It reads the same rule table the per-file ratchet and the codemod read, so what it reports is what
 * the gate counts. Nothing is sent anywhere: the text stays in the page.
 *
 * Copy is in both interface languages here because the shared diagnostics catalogs belong to
 * another lane.
 *
 * The examples above and in the two input hints are physical utilities on purpose, since they are
 * the text the panel audits, so `tests/rtl/physical-direction-baseline.json` records this file at
 * its current measured count. Change the examples and that number moves with them.
 */
import { useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import {
  auditSource,
  countFindingsByKind,
  logicalToken,
  rewriteSource,
} from '@learning-hub/core/i18n/rtl-audit'
import { Badge, EmptyState, PageHeader, TextArea } from '@/ui'
import { formatAppNumber } from '@/lib/format'
import { counted } from './counted'
import { useStoredSetting } from '@/lib/settings-store'

const COPY = {
  en: {
    title: 'Direction audit',
    intro:
      'Paste a class list or component source. Physical sides stay on the same side in Arabic, so each one is listed with the logical class that mirrors.',
    input: 'Source to check',
    hint: 'For example: ml-2 text-left border-r',
    clean: 'No physical-direction classes found',
    cleanBody: 'Every direction class in this text is logical, or the text has none.',
    total: (n: number) => `${n} to fix`,
    where: (line: number, column: number) => `line ${line}, column ${column}`,
    rewritten: 'Rewritten with logical classes',
    kinds: {
      spacing: 'spacing',
      inset: 'inset',
      'text-align': 'text align',
      border: 'border',
      radius: 'radius',
      float: 'float',
      clear: 'clear',
    } as Record<string, string>,
  },
  ar: {
    title: 'فحص الاتجاه',
    intro:
      'الصق قائمة أصناف أو كود مكوّن. الجهات الفيزيائية تبقى في مكانها في العربية، لذلك تُعرض كل واحدة مع الصنف المنطقي الذي ينعكس.',
    input: 'النص المراد فحصه',
    hint: 'مثال: ml-2 text-left border-r',
    clean: 'لا توجد أصناف اتجاه فيزيائية',
    cleanBody: 'كل أصناف الاتجاه في هذا النص منطقية، أو لا يحتوي النص على أي منها.',
    total: (n: number) =>
      counted(
        '{n, plural, zero {لا أصناف تحتاج إصلاحًا} one {صنف واحد يحتاج إصلاحًا} two {صنفان يحتاجان إصلاحًا} few {# أصناف تحتاج إصلاحًا} many {# صنفًا يحتاج إصلاحًا} other {# صنف يحتاج إصلاحًا}}',
        'ar',
        n,
      ),
    where: (line: number, column: number) =>
      counted('السطر {line}، العمود {column}', 'ar', { line, column }),
    rewritten: 'بعد الاستبدال بأصناف منطقية',
    kinds: {
      spacing: 'تباعد',
      inset: 'إزاحة',
      'text-align': 'محاذاة النص',
      border: 'حد',
      radius: 'استدارة',
      float: 'طفو',
      clear: 'إلغاء الطفو',
    } as Record<string, string>,
  },
} as const

export function DirectionAuditPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const lang = locale === 'ar' ? 'ar' : 'en'
  const words = COPY[lang]
  const [text, setText] = useState('')
  const findings = text.trim() === '' ? [] : auditSource(text)
  const counts = countFindingsByKind(findings)
  const fixed = findings.length > 0 ? rewriteSource(text).source : ''

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      data-testid="direction-audit-panel"
    >
      <PageHeader
        title={words.title}
        subtitle={words.intro}
        icon={<ArrowLeftRight className="h-5 w-5" />}
      />
      <TextArea
        label={words.input}
        hint={words.hint}
        value={text}
        dir="ltr"
        spellCheck={false}
        onChange={(e) => setText(e.target.value)}
      />
      {text.trim() === '' ? null : findings.length === 0 ? (
        <EmptyState title={words.clean}>{words.cleanBody}</EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <Badge tone="warning">{words.total(counts.total)}</Badge>
            {(['spacing', 'inset', 'text-align', 'border', 'radius', 'float', 'clear'] as const)
              .filter((kind) => counts[kind] > 0)
              .map((kind) => (
                <Badge key={kind} tone="neutral">
                  {words.kinds[kind]}: {formatAppNumber(counts[kind])}
                </Badge>
              ))}
          </div>
          <ul className="divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)">
            {findings.map((f) => (
              <li key={f.index} className="flex flex-wrap items-center gap-2 py-2">
                <span dir="ltr" className="font-mono text-xs">
                  {f.token}
                </span>
                <span aria-hidden>{lang === 'ar' ? '←' : '→'}</span>
                <span dir="ltr" className="font-mono text-xs">
                  {logicalToken(f.token)}
                </span>
                <span className="ms-auto text-xs text-tertiary">
                  {words.where(f.line, f.column)}
                </span>
              </li>
            ))}
          </ul>
          <TextArea label={words.rewritten} value={fixed} dir="ltr" readOnly spellCheck={false} />
        </>
      )}
    </div>
  )
}
