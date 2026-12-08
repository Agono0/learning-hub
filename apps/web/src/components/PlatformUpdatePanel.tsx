'use client'

/**
 * What an update will do, answered from the platform rules (spec 25, T4).
 *
 * The questions after an update prompt are "what did it verify", "when may it apply" and "what can
 * it touch". This panel puts the case in front of `updateFacts` and shows the answer with the rule
 * behind it, then lists the rules that hold whatever the case is. Nothing is stored and nothing is
 * sent: the case is a handful of switches the person sets here.
 */
import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import {
  defaultUpdateCase,
  standingUpdateRules,
  updateFacts,
  updateSummary,
  type UpdateCase,
  type UpdateFact,
  type UpdateGroup,
  type UpdateLang,
} from '@/lib/platform-update-facts'

type Words = Record<UpdateLang, string>

const GROUPS: Array<{ id: UpdateGroup; title: Words }> = [
  { id: 'verify', title: { en: 'What it verifies', ar: 'ما يتحقق منه' } },
  { id: 'apply', title: { en: 'When it may apply', ar: 'متى يجوز تطبيقه' } },
  {
    id: 'install',
    title: { en: 'What an install or uninstall may touch', ar: 'ما قد يمسّه التثبيت أو إلغاؤه' },
  },
  {
    id: 'release',
    title: { en: 'What a release has to satisfy', ar: 'ما يجب أن يستوفيه الإصدار' },
  },
]

const KINDS: Array<{ id: UpdateCase['updateKind']; label: Words }> = [
  { id: 'regular', label: { en: 'Regular', ar: 'عادي' } },
  { id: 'security', label: { en: 'Security', ar: 'أمني' } },
  { id: 'critical-security', label: { en: 'Critical security', ar: 'أمني حرج' } },
]

const COPY: Record<string, Words> = {
  title: { en: 'Updates', ar: 'التحديثات' },
  copy: { en: 'Copy summary', ar: 'نسخ الملخص' },
  intro: {
    en: 'What the platform layer does with an update, and the rule behind each answer. Set the case below; nothing here installs anything, stores anything, or leaves the device.',
    ar: 'ماذا تفعل طبقة المنصة بالتحديث، والقاعدة وراء كل إجابة. اضبط الحالة أدناه. لا شيء هنا يثبّت أي شيء أو يحفظه أو يغادر الجهاز.',
  },
  channel: { en: 'Channel', ar: 'القناة' },
  stable: { en: 'stable', ar: 'مستقرة' },
  nightly: { en: 'nightly', ar: 'ليلية' },
  kind: { en: 'Kind of update', ar: 'نوع التحديث' },
  always: { en: 'Whatever the case is', ar: 'أيًّا كانت الحالة' },
  copied: { en: 'Summary copied.', ar: 'تم نسخ الملخص.' },
  clipboard: {
    en: 'The clipboard is unavailable here; select the lines above instead.',
    ar: 'الحافظة غير متاحة هنا. حدّد الأسطر أعلاه ونسخها بنفسك.',
  },
}

function FactList({ facts }: { facts: UpdateFact[] }) {
  return (
    <dl className="grid gap-2 text-sm sm:grid-cols-2">
      {facts.map((fact) => (
        <div key={fact.key} className="flex flex-col gap-0.5">
          <dt className="text-tertiary">{fact.label}</dt>
          <dd>{fact.value}</dd>
          <dd dir="ltr" className="text-start text-xs text-tertiary [overflow-wrap:anywhere]">
            {fact.rule}
          </dd>
        </div>
      ))}
    </dl>
  )
}

const CHECKS: Array<{ key: keyof UpdateCase; label: Words }> = [
  {
    key: 'manifestSignatureOk',
    label: { en: 'The manifest signature verified', ar: 'تم التحقق من توقيع قائمة الملفات' },
  },
  { key: 'fileHashesOk', label: { en: 'Every file hash matched', ar: 'تطابقت بصمة كل ملف' } },
  {
    key: 'sessionActive',
    label: { en: 'A session with unsaved work is open', ar: 'توجد جلسة مفتوحة فيها عمل غير محفوظ' },
  },
  { key: 'metered', label: { en: 'The connection is metered', ar: 'الاتصال محدود الباقة' } },
  { key: 'deltaApplies', label: { en: 'The delta applies', ar: 'التحديث الجزئي ينطبق' } },
  {
    key: 'enterpriseDisablesDeferral',
    label: { en: 'A managing policy forbids deferral', ar: 'سياسة إدارية تمنع التأجيل' },
  },
]

const NUMBERS: Array<{ key: keyof UpdateCase; label: Words }> = [
  { key: 'runningVersion', label: { en: 'Running version', ar: 'النسخة الحالية' } },
  { key: 'offeredVersion', label: { en: 'Version on offer', ar: 'النسخة المعروضة' } },
  {
    key: 'refetchesSoFar',
    label: { en: 'Corrupt downloads re-fetched', ar: 'مرات إعادة جلب التنزيل التالف' },
  },
  { key: 'failuresInARow', label: { en: 'Failures in a row', ar: 'الإخفاقات المتتالية' } },
  { key: 'deferralAgeDays', label: { en: 'Deferred for (days)', ar: 'مدة التأجيل (بالأيام)' } },
  {
    key: 'certDaysRemaining',
    label: { en: 'Signing certificate (days left)', ar: 'شهادة التوقيع (الأيام المتبقية)' },
  },
]

export function PlatformUpdatePanel() {
  const stored = useStoredSetting<string>('language.locale')
  const lang: UpdateLang = stored === 'ar' ? 'ar' : 'en'
  const w = (key: string) => COPY[key]![lang]
  const [input, setInput] = useState<UpdateCase>(() => defaultUpdateCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => updateFacts(input, lang), [input, lang])
  const standing = useMemo(() => standingUpdateRules(lang), [lang])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(updateSummary(input, lang))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input, lang])

  return (
    <Panel
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      title={w('title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {w('copy')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{w('intro')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{w('channel')}</span>
          <select
            className="rounded border px-2 py-1"
            value={input.channel}
            onChange={(event) =>
              setInput((current) => ({
                ...current,
                channel: event.target.value as UpdateCase['channel'],
              }))
            }
          >
            <option value="stable">{w('stable')}</option>
            <option value="nightly">{w('nightly')}</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{w('kind')}</span>
          <select
            className="rounded border px-2 py-1"
            value={input.updateKind}
            onChange={(event) =>
              setInput((current) => ({
                ...current,
                updateKind: event.target.value as UpdateCase['updateKind'],
              }))
            }
          >
            {KINDS.map((kind) => (
              <option key={kind.id} value={kind.id}>
                {kind.label[lang]}
              </option>
            ))}
          </select>
        </label>
        {NUMBERS.map((field) => (
          <label key={field.key} className="flex flex-col gap-1">
            <span className="text-tertiary">{field.label[lang]}</span>
            <input
              className="rounded border px-2 py-1"
              type="number"
              min={0}
              value={String(input[field.key])}
              onChange={(event) => {
                const next = Number(event.target.value)
                setInput((current) => ({
                  ...current,
                  [field.key]: Number.isFinite(next) ? next : 0,
                }))
              }}
            />
          </label>
        ))}
      </div>

      <div className="grid gap-2 text-sm sm:grid-cols-2">
        {CHECKS.map((check) => (
          <label
            key={check.key}
            className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11"
          >
            <input
              type="checkbox"
              checked={Boolean(input[check.key])}
              onChange={(event) =>
                setInput((current) => ({ ...current, [check.key]: event.target.checked }))
              }
            />
            {check.label[lang]}
          </label>
        ))}
      </div>

      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {group.title[lang]}
          </h3>
          <FactList facts={facts.filter((fact) => fact.group === group.id)} />
        </div>
      ))}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {w('always')}
        </h3>
        <FactList facts={standing} />
      </div>

      {copied === 'copied' ? <Callout tone="success">{w('copied')}</Callout> : null}
      {copied === 'failed' ? <Callout tone="warning">{w('clipboard')}</Callout> : null}
    </Panel>
  )
}
