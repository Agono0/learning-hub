'use client'

/**
 * Diagnostics > Feature flags (REL-407, REL-506). What the flag system knows, in one place: every
 * flag the build declares with the value it resolves to on this install and the reason, the
 * hygiene counts a periodic check reports (experiments past their expiry, release flags with no
 * expiry, flags with no owner), and the kill switches an incident can pull.
 *
 * A flag only appears here when the code registers it, so an empty list is a true answer, and the
 * screen says so instead of showing a blank table. The kill switch list is the set of switches
 * that exist, with what each one would turn off.
 *
 * Copy is in both interface languages in this file because the shared diagnostics catalogs belong
 * to another lane.
 */
import { Flag } from 'lucide-react'
import {
  KILL_SWITCHES,
  flagHygiene,
  registeredFlags,
  resolveAllFlags,
} from '@learning-hub/core/flags/index'
import { Badge, EmptyState, PageHeader } from '@/ui'
import { counted } from './counted'
import { useStoredSetting } from '@/lib/settings-store'

const COPY = {
  en: {
    title: 'Feature flags',
    intro:
      'The flags this build declares, what they resolve to here, and the switches an incident can pull.',
    flags: 'Flags',
    noneTitle: 'No flags are declared',
    noneBody:
      'This build ships every feature on. A flag shows up here as soon as the code declares one.',
    value: 'Value',
    owner: 'Owner',
    expiresAt: 'Expires',
    hygiene: 'Hygiene',
    expired: (n: number) => counted('{n} past expiry', 'en', n),
    openEnded: (n: number) =>
      counted(
        '{n, plural, one {# release without expiry} other {# releases without expiry}}',
        'en',
        n,
      ),
    ownerless: (n: number) => counted('{n} without owner', 'en', n),
    killSwitches: 'Kill switches',
    kills: {} as Record<string, string>,
    reasons: {
      default: 'default',
      override: 'local override',
      'channel-off': 'off on this channel',
      expired: 'expired',
      'rollout-in': 'in the rollout',
      'rollout-out': 'not in the rollout yet',
      'kill-switch': 'kill switch pulled',
    } as Record<string, string>,
  },
  ar: {
    title: 'مفاتيح الميزات',
    intro:
      'المفاتيح التي يعلنها هذا الإصدار، وما تؤول إليه هنا، ومفاتيح الإيقاف التي يمكن سحبها وقت حادثة.',
    flags: 'المفاتيح',
    noneTitle: 'لا توجد مفاتيح معلنة',
    noneBody: 'هذا الإصدار يشغّل كل الميزات. يظهر المفتاح هنا بمجرد أن يعلنه الكود.',
    value: 'القيمة',
    owner: 'المسؤول',
    expiresAt: 'ينتهي في',
    hygiene: 'سلامة القائمة',
    expired: (n: number) =>
      counted(
        '{n, plural, zero {لا مفاتيح تجاوزت تاريخ الانتهاء} one {مفتاح واحد تجاوز تاريخ الانتهاء} two {مفتاحان تجاوزا تاريخ الانتهاء} few {# مفاتيح تجاوزت تاريخ الانتهاء} many {# مفتاحًا تجاوز تاريخ الانتهاء} other {# مفتاح تجاوز تاريخ الانتهاء}}',
        'ar',
        n,
      ),
    openEnded: (n: number) =>
      counted(
        '{n, plural, zero {لا إصدارات بلا تاريخ انتهاء} one {إصدار واحد بلا تاريخ انتهاء} two {إصداران بلا تاريخ انتهاء} few {# إصدارات بلا تاريخ انتهاء} many {# إصدارًا بلا تاريخ انتهاء} other {# إصدار بلا تاريخ انتهاء}}',
        'ar',
        n,
      ),
    ownerless: (n: number) =>
      counted(
        '{n, plural, zero {لا مفاتيح بلا مسؤول} one {مفتاح واحد بلا مسؤول} two {مفتاحان بلا مسؤول} few {# مفاتيح بلا مسؤول} many {# مفتاحًا بلا مسؤول} other {# مفتاح بلا مسؤول}}',
        'ar',
        n,
      ),
    killSwitches: 'مفاتيح الإيقاف',
    kills: {
      'kill.worker-rooms': 'الدوريات والمبارزات وغارات الزعماء (غرف العمل)',
      'kill.ai-calls': 'كل نداءات مزوّدي الذكاء الاصطناعي الخارجية، ويبقى الوضع اليدوي متاحًا',
      'kill.updates': 'أداة التحديث داخل التطبيق',
      'kill.telemetry': 'رفع تقارير الأعطال والقياس، وتبقى التشخيصات المحلية تعمل',
    } as Record<string, string>,
    reasons: {
      default: 'الافتراضي',
      override: 'تجاوز محلي',
      'channel-off': 'متوقف على هذه القناة',
      expired: 'منتهي',
      'rollout-in': 'ضمن الطرح',
      'rollout-out': 'خارج الطرح حاليًا',
      'kill-switch': 'تم سحب مفتاح الإيقاف',
    } as Record<string, string>,
  },
} as const

/**
 * The flag channel from the build's real update channel (LH_UPDATE_CHANNEL, baked by next.config.ts).
 * NODE_ENV cannot tell them apart: every built app, nightly and play included, runs as production.
 * Mapping: play is the store build, nightly is the dev-facing channel, beta is beta, anything else is prod.
 */
function flagChannel(updateChannel: string | undefined): 'dev' | 'beta' | 'store' | 'prod' {
  if (process.env.NODE_ENV !== 'production') return 'dev'
  switch (updateChannel) {
    case 'play':
      return 'store'
    case 'beta':
      return 'beta'
    case 'nightly':
      return 'dev'
    default:
      return 'prod'
  }
}

export function FeatureFlagsPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const lang = locale === 'ar' ? 'ar' : 'en'
  const words = COPY[lang]
  const today = new Date().toISOString().slice(0, 10)
  const channel = flagChannel(process.env.LH_UPDATE_CHANNEL)
  const flags = registeredFlags()
  const resolved = new Map(resolveAllFlags({ channel, today }).map((r) => [r.key, r]))
  const hygiene = flagHygiene(today)

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      data-testid="feature-flags-panel"
    >
      <PageHeader title={words.title} subtitle={words.intro} icon={<Flag className="h-5 w-5" />} />

      <section className="space-y-2">
        <h2 className="text-sm font-medium">{words.flags}</h2>
        {flags.length === 0 ? (
          <EmptyState title={words.noneTitle}>{words.noneBody}</EmptyState>
        ) : (
          <ul className="divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)">
            {flags.map((flag) => {
              const r = resolved.get(flag.key)
              return (
                <li key={flag.key} className="flex flex-wrap items-center gap-2 py-2">
                  <span dir="ltr" className="font-mono text-xs">
                    {flag.key}
                  </span>
                  <Badge tone="neutral">{flag.kind}</Badge>
                  <span className="text-xs text-tertiary">
                    {words.value}: <span dir="ltr">{String(r?.value ?? flag.defaultValue)}</span>
                    {r ? ` (${words.reasons[r.reason] ?? r.reason})` : ''}
                  </span>
                  <span className="text-xs text-tertiary">
                    {words.owner}: {flag.owner}
                  </span>
                  {flag.expiresAt ? (
                    <span className="text-xs text-tertiary">
                      {words.expiresAt}: <span dir="ltr">{flag.expiresAt}</span>
                    </span>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium">{words.hygiene}</h2>
        <div className="flex flex-wrap gap-2">
          <Badge tone={hygiene.expired.length > 0 ? 'warning' : 'neutral'}>
            {words.expired(hygiene.expired.length)}
          </Badge>
          <Badge tone="neutral">{words.openEnded(hygiene.openEnded.length)}</Badge>
          <Badge tone={hygiene.ownerless.length > 0 ? 'warning' : 'neutral'}>
            {words.ownerless(hygiene.ownerless.length)}
          </Badge>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium">{words.killSwitches}</h2>
        <ul className="divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)">
          {KILL_SWITCHES.map((sw) => (
            <li key={sw.key} className="flex flex-col gap-0.5 py-2">
              <span dir="ltr" className="font-mono text-xs">
                {sw.key}
              </span>
              <span className="text-xs text-tertiary">{words.kills[sw.key] ?? sw.disables}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
