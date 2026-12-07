'use client'

/**
 * Settings > Embeds (KNW-350). Which sites a page may show inside a frame, and what happens to
 * everything else.
 *
 * A link to a site on the built-in list becomes a sandboxed frame. A link to any other site is a
 * bookmark card and never a frame. A person can add a site of their own to this device's list: it
 * must be https, it must name one host (never a whole top-level domain such as `*.com`), and the
 * host has to be typed out to confirm it. The check box lets anyone see, before pasting a link into
 * a page, which of the two it will be. The decisions come from the core embed rules, so this screen
 * and the renderer cannot disagree.
 *
 * A site added to this device's list is a bookmark card too: the frame origins are fixed at build
 * time from the built-in list (`frame-src` in apps/web/next.config.ts), so nothing on this list can
 * ever be framed (#4791). The copy says that rather than promising an embed the app cannot show.
 *
 * The list is kept on this device. Copy is in both interface languages here because the shared
 * settings catalogs belong to another lane.
 */
import { useEffect, useState } from 'react'
import { Globe } from 'lucide-react'
import { EMBED_PROVIDERS, addHost, decideEmbed, removeHost } from '@learning-hub/core/embeds/hosts'
import { Badge, Button, Callout, EmptyState, PageHeader, TextField } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'

const STORAGE_KEY = 'lh-embed-workspace-hosts'

function readHosts(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw === null ? [] : JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((h): h is string => typeof h === 'string') : []
  } catch {
    return []
  }
}

function writeHosts(hosts: readonly string[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(hosts))
    return true
  } catch {
    return false
  }
}

type Refusal = 'https-only' | 'bad-host' | 'whole-tld' | 'confirm-mismatch'

const COPY = {
  en: {
    title: 'Embeds',
    intro:
      'The sites a link can be shown from inside a frame. A link to any other site is a bookmark card that opens in a new tab.',
    builtIn: 'Built-in sites',
    terms: 'Terms',
    yours: 'Sites you added on this device',
    none: 'You have not added any site.',
    noneBody:
      'A site you add here becomes a bookmark card that opens in a new tab, never a frame: only the built-in sites can be framed.',
    addTitle: 'Add a site',
    addUrl: 'Site address',
    addUrlHint: 'Starts with https://, for example https://example.org',
    confirm: 'Type the host to confirm',
    confirmHint: 'Type the host exactly, for example example.org',
    add: 'Add site',
    remove: 'Remove',
    removeNote: "A removed site's links show as bookmark cards from then on.",
    testTitle: 'Check a link',
    testUrl: 'Link to check',
    testFrame: (name: string) => `This will open as a ${name} frame.`,
    testUnlisted: 'This will show as a bookmark card: the site is not on either list.',
    testNoId: 'This will show as a bookmark card: the link has nothing to embed.',
    testListed:
      'This will show as a bookmark card that opens in a new tab: the site is on your list, and only the built-in sites can be framed.',
    refusals: {
      'https-only': 'Only https addresses can be added.',
      'bad-host': 'That is not a site address.',
      'whole-tld': 'A whole domain ending such as *.com cannot be added.',
      'confirm-mismatch': 'The typed host does not match the address.',
    } as Record<Refusal, string>,
    saveFailed: 'This device could not keep the list, so it lasts for this visit only.',
  },
  ar: {
    title: 'التضمين',
    intro: 'المواقع التي يمكن عرض رابط منها داخل إطار. أي رابط إلى موقع آخر يبقى بطاقة رابط تُفتح في تبويب جديد.',
    builtIn: 'المواقع المدمجة',
    terms: 'الشروط',
    yours: 'المواقع التي أضفتها على هذا الجهاز',
    none: 'لم تضف أي موقع.',
    noneBody:
      'الموقع الذي تضيفه هنا يصبح بطاقة رابط تُفتح في تبويب جديد، ولا يُعرض داخل إطار: المواقع المدمجة وحدها هي التي تُعرض داخل إطار.',
    addTitle: 'إضافة موقع',
    addUrl: 'عنوان الموقع',
    addUrlHint: 'يبدأ بـ https مثل https://example.org',
    confirm: 'اكتب اسم المضيف للتأكيد',
    confirmHint: 'اكتب المضيف كما هو، مثل example.org',
    add: 'إضافة الموقع',
    remove: 'إزالة',
    removeNote: 'روابط الموقع المُزال تظهر كبطاقات رابط من هذه اللحظة.',
    testTitle: 'فحص رابط',
    testUrl: 'الرابط المراد فحصه',
    testFrame: (name: string) => `سيُفتح هذا الرابط داخل إطار ${name}.`,
    testUnlisted: 'سيظهر هذا الرابط كبطاقة رابط: الموقع ليس في أي من القائمتين.',
    testNoId: 'سيظهر هذا الرابط كبطاقة رابط: لا يوجد فيه ما يمكن تضمينه.',
    testListed:
      'سيظهر هذا الرابط كبطاقة رابط تُفتح في تبويب جديد: الموقع في قائمتك، والمواقع المدمجة وحدها يمكن عرضها داخل إطار.',
    refusals: {
      'https-only': 'يمكن إضافة عناوين https فقط.',
      'bad-host': 'هذا ليس عنوان موقع.',
      'whole-tld': 'لا يمكن إضافة نطاق كامل مثل *.com.',
      'confirm-mismatch': 'المضيف المكتوب لا يطابق العنوان.',
    } as Record<Refusal, string>,
    saveFailed: 'تعذّر على هذا الجهاز حفظ القائمة، فستبقى خلال هذه الزيارة فقط.',
  },
} as const

export function EmbedHostsPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const lang = locale === 'ar' ? 'ar' : 'en'
  const words = COPY[lang]
  const [hosts, setHosts] = useState<string[]>([])
  const [url, setUrl] = useState('')
  const [typed, setTyped] = useState('')
  const [probe, setProbe] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    setHosts(readHosts())
  }, [])

  const save = (next: string[]) => {
    setHosts(next)
    setSaveFailed(!writeHosts(next))
  }

  const add = () => {
    const result = addHost({ url, typedConfirm: typed, workspaceHosts: hosts })
    if (!result.ok) {
      setError(words.refusals[result.refused])
      return
    }
    setError(null)
    if (!hosts.includes(result.host)) save([...hosts, result.host])
    setUrl('')
    setTyped('')
  }

  const decision =
    probe.trim() === '' ? null : decideEmbed({ url: probe.trim(), workspaceHosts: hosts })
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
        <h2 className="text-sm font-medium">{words.yours}</h2>
        {hosts.length === 0 ? (
          <EmptyState title={words.none}>{words.noneBody}</EmptyState>
        ) : (
          <ul className="divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)">
            {hosts.map((host) => (
              <li key={host} className="flex items-center justify-between gap-2 py-2">
                <span dir="ltr">{host}</span>
                <Button variant="ghost" onClick={() => save(removeHost(hosts, host).hosts)}>
                  {words.remove}
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-tertiary">{words.removeNote}</p>
        {saveFailed ? <Callout tone="warning">{words.saveFailed}</Callout> : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">{words.addTitle}</h2>
        <TextField
          label={words.addUrl}
          hint={words.addUrlHint}
          value={url}
          dir="ltr"
          onChange={(e) => setUrl(e.target.value)}
        />
        <TextField
          label={words.confirm}
          hint={words.confirmHint}
          value={typed}
          dir="ltr"
          onChange={(e) => setTyped(e.target.value)}
        />
        {error === null ? null : (
          <p role="alert" className="text-xs text-danger-text">
            {error}
          </p>
        )}
        <Button onClick={add}>{words.add}</Button>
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
                : decision.reason === 'listed-host'
                  ? words.testListed
                  : words.testUnlisted}
          </p>
        )}
      </section>
    </div>
  )
}
