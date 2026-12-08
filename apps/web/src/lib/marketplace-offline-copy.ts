/**
 * Words for the marketplace offline page and install queue (MKT-900, MKT-901), English and Arabic.
 * They sit beside the component, not in the lane catalog: their keys are families and
 * `allOfflineStrings` walks the whole map to collect every string, so the map is read as a group
 * rather than by key. Reviewed 2026-12-08 and kept under the keep-nested branch.
 *
 * An earlier version of this note said the move waited on two open PRs, #1463 and #1465. Both are
 * long closed, so the reference is removed rather than left pointing at work that no longer exists.
 */
import type { AgeParts, QueuedFailureReason } from '@learning-hub/core/marketplace'

export type OfflineLang = 'en' | 'ar'

const EN = {
  offlineLine: 'You are offline. Showing the page you saved {age}.',
  noPageSaved: 'You are offline and this page was never saved. It will load when you reconnect.',
  justNow: 'just now',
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
  detailNeedsConnection: '{name}: details need a connection.',
  detailNeedsConnectionBare: 'Details need a connection.',
  retry: 'Retry',
  retryWaiting: 'Retry (available when you are online)',
  storageTitle: 'Offline storage',
  storageSavedPages: 'Saved pages',
  storageQueued: 'Queued installs',
  storageSavedPagesNote:
    'Removes saved pages and the saved catalog. They download again when you browse online.',
  storageQueuedNote: 'Cancels the queued installs. Nothing installed is removed.',
  storageAllNote:
    'Removes every saved page and cancels queued installs. Installed themes stay installed.',
  storageClear: 'Clear',
  storageClearAll: 'Clear all',
  storageConfirmQueued: 'This cancels {n} queued installs. Continue?',
  storageConfirmQueuedOne: 'This cancels 1 queued install. Continue?',
  storageConfirm: 'Yes, clear',
  storageBack: 'Keep',
  storageCleared: 'Cleared.',
  storageEmpty: 'Nothing is saved on this device.',
  storageInstalledSafe:
    'Your installed themes and your own pages are never counted or removed here.',
  count: '{n}',
  unit: {
    minute: ['{n} minute ago', '{n} minutes ago'],
    hour: ['{n} hour ago', '{n} hours ago'],
    day: ['{n} day ago', '{n} days ago'],
  },
}

/** Arabic counted nouns: one, two (dual), 3 to 10 (plural), 11 and over (singular accusative). */
const AR_AGE = {
  minute: ['قبل دقيقة', 'قبل دقيقتين', 'قبل {n} دقائق', 'قبل {n} دقيقة'],
  hour: ['قبل ساعة', 'قبل ساعتين', 'قبل {n} ساعات', 'قبل {n} ساعة'],
  day: ['قبل يوم', 'قبل يومين', 'قبل {n} أيام', 'قبل {n} يومًا'],
} as const

const AR = {
  offlineLine: 'أنت غير متصل. تظهر الصفحة التي حفظتها {age}.',
  noPageSaved: 'أنت غير متصل ولم تُحفظ هذه الصفحة من قبل. ستُحمَّل عند عودة الاتصال.',
  justNow: 'الآن',
  pending: 'بانتظار الاتصال',
  queueInstall: 'ثبّت عند عودة الاتصال',
  queued: 'أُضيف التثبيت إلى الانتظار. سيعمل عند عودة الاتصال.',
  queuedHint: 'لا يمكن استخدامه قبل اكتماله.',
  cancel: 'ألغِ التثبيت المنتظر',
  cancelled: 'أُلغي التثبيت المنتظر.',
  limit: 'قائمة الانتظار تتسع لعشرة تثبيتات. انتظر اكتمال واحد أو ألغِ واحدًا.',
  duplicate: 'هذا الإصدار في الانتظار بالفعل.',
  noStorage: 'هذا المتصفح لا يستطيع حفظ قائمة الانتظار، لذلك لم يُضف التثبيت.',
  flushed: 'انتهت التثبيتات المنتظرة: نجح {done} وفشل {failed}.',
  dismiss: 'إخفاء',
  resultsTitle: 'التثبيتات المنتظرة',
  installed: 'تم التثبيت',
  reasonIntegrity: 'فشلت حزمة التثبيت في فحص السلامة.',
  reasonVersion: 'تغيّر هذا الإصدار أو لا يمكن تثبيته على إصدار تطبيقك.',
  reasonUnavailable: 'لم يعد هذا التصميم متاحًا.',
  detailNeedsConnection: '{name}: التفاصيل تحتاج إلى اتصال.',
  detailNeedsConnectionBare: 'التفاصيل تحتاج إلى اتصال.',
  retry: 'أعد المحاولة',
  retryWaiting: 'أعد المحاولة (تتاح عند عودة الاتصال)',
  storageTitle: 'التخزين دون اتصال',
  storageSavedPages: 'الصفحات المحفوظة',
  storageQueued: 'التثبيتات المنتظرة',
  storageSavedPagesNote: 'يزيل الصفحات المحفوظة والفهرس المحفوظ. تُنزَّل من جديد عند التصفح متصلًا.',
  storageQueuedNote: 'يلغي التثبيتات المنتظرة. لا يُزال شيء مثبَّت.',
  storageAllNote: 'يزيل كل الصفحات المحفوظة ويلغي التثبيتات المنتظرة. تبقى التصاميم المثبَّتة مثبَّتة.',
  storageClear: 'امسح',
  storageClearAll: 'امسح الكل',
  storageConfirmQueued: 'سيُلغى {n} من التثبيتات المنتظرة. هل تتابع؟',
  storageConfirmQueuedOne: 'سيُلغى تثبيت واحد منتظر. هل تتابع؟',
  storageConfirm: 'نعم، امسح',
  storageBack: 'أبقِ',
  storageCleared: 'تم المسح.',
  storageEmpty: 'لا شيء محفوظ على هذا الجهاز.',
  storageInstalledSafe: 'التصاميم المثبَّتة وصفحاتك لا تُحسب ولا تُزال هنا.',
  count: '{n}',
  unit: {
    minute: [AR_AGE.minute[0], AR_AGE.minute[2]],
    hour: [AR_AGE.hour[0], AR_AGE.hour[2]],
    day: [AR_AGE.day[0], AR_AGE.day[2]],
  },
}

type Copy = typeof EN
type Key = Exclude<keyof Copy, 'unit'>

function fill(text: string, params?: Record<string, string | number>): string {
  return params ? text.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? '')) : text
}

/** Both locales, in the shape `scripts/check-arabic-quality.mjs` reads a copy module in. */
export const MARKETPLACE_OFFLINE_COPY: Record<OfflineLang, typeof EN> = { en: EN, ar: AR }

/** Every string, for the guard that offline copy never says "not found" (MKT-905 rule 7). */
export function allOfflineStrings(lang: OfflineLang): string[] {
  const table: Copy = lang === 'ar' ? AR : EN
  return Object.entries(table).flatMap(([, v]) =>
    typeof v === 'string' ? [v] : Object.values(v).flat(),
  )
}

export function offlineCopy(lang: OfflineLang) {
  const table: Copy = lang === 'ar' ? AR : EN
  const text = (key: Key, params?: Record<string, string | number>) => fill(table[key], params)
  return {
    text,
    /** "3 hours ago" / "قبل 3 ساعات", with Arabic's own singular form for one. */
    age(parts: AgeParts): string {
      // A page saved in this same minute is not a minute old.
      if (parts.count === 0) return text('justNow')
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
