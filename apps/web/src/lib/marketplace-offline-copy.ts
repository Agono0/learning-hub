/**
 * Words for the marketplace offline page and install queue (MKT-900, MKT-901), English and Arabic.
 * They sit beside the component, not in the lane catalog, because the lane index file is changed by two
 * open PRs (#1463, #1465); moving them there is a mechanical follow-up once those land.
 */
import type { AgeParts, QueuedFailureReason } from '@learning-hub/core/marketplace'

export type OfflineLang = 'en' | 'ar'

const EN = {
  offlineLine: 'You are offline. Showing the page you saved {age}.',
  noPageSaved: 'You are offline and this page was never saved. It will load when you reconnect.',
  pending: 'Waiting for a connection',
  queueInstall: 'Install when online',
  queued: 'Install queued. It runs when you reconnect.',
  queuedHint: 'Not usable until it finishes.',
  cancel: 'Cancel queued install',
  cancelled: 'Queued install cancelled.',
  limit: 'The queue holds 10 installs. Wait for one to finish or cancel one.',
  duplicate: 'That version is already queued.',
  noStorage: 'This browser cannot keep the queue, so the install was not queued.',
  flushed: 'Queued installs finished: {done} installed, {failed} failed.',
  dismiss: 'Dismiss',
  resultsTitle: 'Queued installs',
  installed: 'Installed',
  reasonIntegrity: 'The package failed its integrity check.',
  reasonVersion: 'This version changed or cannot be installed on your app version.',
  reasonUnavailable: 'This theme is no longer available.',
  unit: {
    minute: ['{n} minute ago', '{n} minutes ago'],
    hour: ['{n} hour ago', '{n} hours ago'],
    day: ['{n} day ago', '{n} days ago'],
  },
}

const AR = {
  offlineLine: 'أنت غير متصل. تظهر الصفحة التي حفظتها {age}.',
  noPageSaved: 'أنت غير متصل ولم تُحفظ هذه الصفحة من قبل. ستُحمَّل عند عودة الاتصال.',
  pending: 'بانتظار الاتصال',
  queueInstall: 'ثبّت عند عودة الاتصال',
  queued: 'أُضيف التثبيت إلى الانتظار. سيعمل عند عودة الاتصال.',
  queuedHint: 'لا يمكن استخدامه قبل اكتماله.',
  cancel: 'ألغِ التثبيت المنتظر',
  cancelled: 'أُلغي التثبيت المنتظر.',
  limit: 'قائمة الانتظار تتسع لعشرة تثبيتات. انتظر اكتمال واحد أو ألغِ واحدًا.',
  duplicate: 'هذا الإصدار في الانتظار بالفعل.',
  noStorage: 'هذا المتصفح لا يستطيع حفظ قائمة الانتظار، لذلك لم يُضف التثبيت.',
  flushed: 'انتهت التثبيتات المنتظرة: ثُبّت {done} وفشل {failed}.',
  dismiss: 'إخفاء',
  resultsTitle: 'التثبيتات المنتظرة',
  installed: 'تم التثبيت',
  reasonIntegrity: 'فشلت حزمة التثبيت في فحص السلامة.',
  reasonVersion: 'تغيّر هذا الإصدار أو لا يمكن تثبيته على إصدار تطبيقك.',
  reasonUnavailable: 'لم يعد هذا التصميم متاحًا.',
  unit: {
    minute: ['قبل دقيقة', 'قبل {n} دقائق'],
    hour: ['قبل ساعة', 'قبل {n} ساعات'],
    day: ['قبل يوم', 'قبل {n} أيام'],
  },
}

/** Arabic counted nouns: one, two (dual), 3 to 10 (plural), 11 and over (singular accusative). */
const AR_AGE = {
  minute: ['قبل دقيقة', 'قبل دقيقتين', 'قبل {n} دقائق', 'قبل {n} دقيقة'],
  hour: ['قبل ساعة', 'قبل ساعتين', 'قبل {n} ساعات', 'قبل {n} ساعة'],
  day: ['قبل يوم', 'قبل يومين', 'قبل {n} أيام', 'قبل {n} يومًا'],
} as const

type Copy = typeof EN
type Key = Exclude<keyof Copy, 'unit'>

function fill(text: string, params?: Record<string, string | number>): string {
  return params ? text.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? '')) : text
}

export function offlineCopy(lang: OfflineLang) {
  const table: Copy = lang === 'ar' ? AR : EN
  const text = (key: Key, params?: Record<string, string | number>) => fill(table[key], params)
  return {
    text,
    /** "3 hours ago" / "قبل 3 ساعات", with Arabic's own singular form for one. */
    age(parts: AgeParts): string {
      if (lang === 'ar') {
        const f = AR_AGE[parts.unit]
        const n = parts.count
        return fill(n === 1 ? f[0] : n === 2 ? f[1] : n <= 10 ? f[2] : f[3], { n })
      }
      const forms = table.unit[parts.unit]
      return fill(parts.count === 1 ? forms[0] : forms[1], { n: parts.count })
    },
    reason(reason: QueuedFailureReason): string {
      return text(
        reason === 'integrity'
          ? 'reasonIntegrity'
          : reason === 'version'
            ? 'reasonVersion'
            : 'reasonUnavailable',
      )
    },
  }
}
