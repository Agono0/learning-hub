'use client'

/**
 * Settings > Embeds (KNW-350). Which sites a page may show inside a frame, and what happens to
 * everything else.
 *
 * A link to a site on the built-in list becomes a sandboxed frame. A link to any other site is a
 * bookmark card and never a frame. The check box lets anyone see, before pasting a link into a
 * page, which of the two it will be. The decisions come from the core embed rules, so this screen
 * and the renderer cannot disagree.
 *
 * There used to be a form here for adding a site of your own to a list kept on this device, with a
 * typed confirmation naming the host. That list is gone, and the form with it: `frame-src` is fixed
 * at build time from the built-in list (`apps/web/next.config.ts`), so a site added here could only
 * ever have become a bookmark card - the same card every other unlisted site already gets. The form
 * promised a choice the app could not give (#4791), so keeping it would have left a setting that
 * changes nothing.
 *
 * Copy is in both interface languages here because the shared settings catalogs belong to another lane.
 */
import { useState } from 'react'
import { Globe } from 'lucide-react'
import { EMBED_PROVIDERS, decideEmbed } from '@learning-hub/core/embeds/hosts'
import { Badge, PageHeader, TextField } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'

const COPY = {
  en: {
    title: 'Embeds',
    intro:
      'The sites a link can be shown from inside a frame. A link to any other site is a bookmark card that opens in a new tab.',
    builtIn: 'Built-in sites',
    terms: 'Terms',
    testTitle: 'Check a link',
    testUrl: 'Link to check',
    testFrame: (name: string) => `This will open as a ${name} frame.`,
    testUnlisted: 'This will show as a bookmark card: the site is not on the built-in list.',
    testNoId: 'This will show as a bookmark card: the link has nothing to embed.',
  },
  ar: {
    title: 'التضمين',
    intro:
      'المواقع التي يمكن عرض رابط منها داخل إطار. أي رابط إلى موقع آخر يبقى بطاقة رابط تُفتح في تبويب جديد.',
    builtIn: 'المواقع المدمجة',
    terms: 'الشروط',
    testTitle: 'فحص رابط',
    testUrl: 'الرابط المراد فحصه',
    testFrame: (name: string) => `سيُفتح هذا الرابط داخل إطار ${name}.`,
    testUnlisted: 'سيظهر هذا الرابط كبطاقة رابط: الموقع ليس في قائمة المواقع المدمجة.',
    testNoId: 'سيظهر هذا الرابط كبطاقة رابط: لا يوجد فيه ما يمكن تضمينه.',
  },
} as const

export function EmbedHostsPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const lang = locale === 'ar' ? 'ar' : 'en'
  const words = COPY[lang]
  const [probe, setProbe] = useState('')

  const decision = probe.trim() === '' ? null : decideEmbed({ url: probe.trim() })
  const frameName =
    decision?.kind === 'frame'
      ? (EMBED_PROVIDERS.find((p) => p.id === decision.providerId)?.name ?? decision.providerId)
      : ''

  return (
    <div
      className="flex w-full flex-col gap-6"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      data-testid="embed-hosts-panel"
    >
      <PageHeader title={words.title} subtitle={words.intro} icon={<Globe className="h-5 w-5" />} />

      <section className="space-y-2">
        <h2 className="text-sm font-medium">{words.builtIn}</h2>
        <ul className="divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)">
          {EMBED_PROVIDERS.map((provider) => (
            <li key={provider.id} className="flex flex-wrap items-center gap-2 py-2">
              <span className="font-medium">{provider.name}</span>
              <Badge tone="neutral">{provider.kind}</Badge>
              <span dir="ltr" className="text-xs text-tertiary">
                {provider.hosts.join(', ')}
              </span>
              <a
                href={provider.termsUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="ms-auto text-xs underline decoration-dotted underline-offset-2"
              >
                {words.terms}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">{words.testTitle}</h2>
        <TextField
          label={words.testUrl}
          value={probe}
          dir="ltr"
          onChange={(e) => setProbe(e.target.value)}
        />
        {decision === null ? null : (
          <p role="status" className="text-sm text-secondary">
            {decision.kind === 'frame'
              ? words.testFrame(frameName)
              : decision.reason === 'no-id'
                ? words.testNoId
                : words.testUnlisted}
          </p>
        )}
      </section>
    </div>
  )
}
