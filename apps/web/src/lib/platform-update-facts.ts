/**
 * @file platform-update-facts.ts
 * @description What the platform layer decides about an update (spec 25, T4).
 *
 * Pure: the panel hands in a case, and this file answers with the rules `platform-updater`,
 * `platform-install` and `platform-release-edge` already own - what gets verified, when an update
 * may apply, what an install or uninstall may touch, and what a release has to satisfy before it
 * ships. Nothing here reads the machine, and nothing is stored or sent.
 */
import {
  FAILURE_PAUSE_THRESHOLD,
  SECURITY_DEFERRAL_WINDOW_DAYS,
  UPDATE_CHECK_INTERVAL_MS,
  UPDATE_FAILURES,
  autoRetryPaused,
  backgroundDownloadAllowed,
  canApplyUpdate,
  corruptDownloadAction,
  deferralAllowed,
  deltaOutcome,
  downloadAllowedDuringSession,
  failureLosesUserData,
  forcedInstallPoint,
  forcedUpdateAllowed,
  otherSlot,
  queuedApplyNeedsSecondDownload,
  readyNotificationAllowed,
  selectApkVariant,
  signatureRetryAllowed,
  updateHashAlgorithm,
  verificationOutcome,
} from '@learning-hub/core/platform-updater'
import {
  FIRST_INTERACTION_TARGET_MS,
  SIZE_BUDGETS,
  SIZE_REGRESSION_FAIL_RATIO,
  channelDataRoot,
  channelsShareDataRoot,
  downgradeAction,
  firstLaunchPermissionAskAllowed,
  firstRunCarouselAllowed,
  installIntegrityVerdict,
  managedInstallSkipsFirstRun,
  partialInstallAction,
  reinstallAfterFullCleanup,
  signInSkippable,
  sizeRegressionFails,
  uninstallRemoves,
  uninstallSurveyAllowed,
  updaterOffersChannel,
} from '@learning-hub/core/platform-install'
import { updatePackageAccepted } from '@learning-hub/core/platform-errors'
import {
  CERT_EXPIRY_ALERT_DAYS,
  betaReportsChannel,
  certExpiryAlert,
  enterpriseChannel,
  metadataRejectionNeedsBuild,
  notarizationSkippable,
  noticesSource,
  renewalChangesIdentity,
  rotationRehearsal,
  sideloadBuildUnsigned,
  sideloadDiffersFromStore,
} from '@learning-hub/core/platform-release-edge'
import type { Translator } from '@learning-hub/core/i18n/index'

/** Which question a line answers, so the panel can head it. */
export type UpdateGroup = 'verify' | 'apply' | 'install' | 'release'

/** One line of the answer: what was decided, and which rule decided it. */
export interface UpdateFact {
  key: string
  group: UpdateGroup
  label: string
  value: string
  rule: string
}

/** The case the panel asks about. Every field is something a person can set. */
export interface UpdateCase {
  /** Which channel the install follows. */
  channel: 'stable' | 'nightly'
  /** The version running now. */
  runningVersion: number
  /** The version on offer. */
  offeredVersion: number
  /** Whether the manifest signature verified. */
  manifestSignatureOk: boolean
  /** Whether every file hash matched. */
  fileHashesOk: boolean
  /** Whether a session with unsaved work is live. */
  sessionActive: boolean
  /** Whether the connection is metered. */
  metered: boolean
  /** Whether the delta applies. */
  deltaApplies: boolean
  /** Corrupt downloads already re-fetched. */
  refetchesSoFar: number
  /** Update failures in a row. */
  failuresInARow: number
  /** What kind of update it is. */
  updateKind: 'regular' | 'security' | 'critical-security'
  /** How long the update has been deferred, in days. */
  deferralAgeDays: number
  /** Whether a managing policy forbids deferral. */
  enterpriseDisablesDeferral: boolean
  /** Days left on the signing certificate. */
  certDaysRemaining: number
}

/** A starting case: a stable install, one version behind, nothing verified yet. */
export function defaultUpdateCase(): UpdateCase {
  return {
    channel: 'stable',
    runningVersion: 12,
    offeredVersion: 13,
    manifestSignatureOk: true,
    fileHashesOk: true,
    sessionActive: false,
    metered: false,
    deltaApplies: true,
    refetchesSoFar: 0,
    failuresInARow: 0,
    updateKind: 'regular',
    deferralAgeDays: 0,
    enterpriseDisablesDeferral: false,
    certDaysRemaining: 180,
  }
}

const HOURS = Math.round(UPDATE_CHECK_INTERVAL_MS / (60 * 60 * 1000))
const BUNDLE_MB = Math.round(SIZE_BUDGETS.mobileBundleBytes / (1024 * 1024))
const DESKTOP_MB = Math.round(SIZE_BUDGETS.desktopInstallerBytes / (1024 * 1024))
const WEB_KB = Math.round(SIZE_BUDGETS.webShellCompressedBytes / 1024)
const REGRESSION_PERCENT = Math.round(SIZE_REGRESSION_FAIL_RATIO * 100)

/** The state names core returns, in words. A name core adds later falls back to itself. */
const STATE_WORDS: Record<string, string> = {
  rollback: 'رجوع إلى النسخة السابقة',
  'repair-offer': 'عرض إصلاح',
  'warn-then-proceed': 'تحذير ثم متابعة',
  block: 'منع',
  'refuse-typed-error': 'يرفض التشغيل',
  'first-install': 'تثبيت جديد',
  'staging-channel-first': 'قناة التجربة أولًا',
  'platform-sanctioned': 'القنوات التي تعتمدها المنصة',
  'dependency-manifest-per-release': 'من قائمة الاعتمادات مع كل إصدار',
  'update-channel': 'قناة التحديث',
  'safe-point': 'نقطة آمنة',
  sha256: 'SHA-256',
}

/** Digits in the reader's own numerals. */
function num(ar: boolean, n: number): string {
  return n.toLocaleString(ar ? 'ar-EG' : 'en')
}

/** A count of days with the Arabic number agreement: one, two, three to ten, then the singular. */
function days(ar: boolean, n: number): string {
  if (!ar) return `${n} days`
  const digits = num(ar, n)
  if (n === 1) return 'يوم واحد'
  if (n === 2) return 'يومان'
  return n >= 3 && n <= 10 ? `${digits} أيام` : `${digits} يومًا`
}

/**
 * Wraps a Latin or numeric token so it keeps its own direction inside an Arabic sentence. English
 * text is returned unchanged. U+2068 and U+2069 are the first-strong isolate pair the app already
 * uses for interpolated values.
 */
function iso(ar: boolean, text: string): string {
  return ar ? `\u2068${text}\u2069` : text
}

/** The decisions that depend on the case in front of us. */
export function updateFacts(input: UpdateCase, translator: Translator): UpdateFact[] {
  const ar = translator.locale === 'ar'
  // The facts' own words come from the lane through the translator, so the copy tooling sees the
  // keys. `pair(en, ar)` is what the groups not yet moved still use, and it goes with the last one.
  const t = translator.t
  const pair = (en: string, arabic: string) => (ar ? arabic : en)
  const word = (state: string) => (ar ? (STATE_WORDS[state] ?? state) : state)
  const verification = verificationOutcome(input.manifestSignatureOk, input.fileHashesOk)
  const accepted = updatePackageAccepted(input.offeredVersion, input.runningVersion)
  const applyNow = canApplyUpdate(input.sessionActive)
  const defer = deferralAllowed(
    input.updateKind === 'critical-security' ? 'security' : input.updateKind,
    input.deferralAgeDays,
    input.enterpriseDisablesDeferral,
  )
  const nightly = input.channel === 'nightly'
  // Nightly ships from the beta channel. Narrowed on the channel itself rather than on `nightly`,
  // so the value stays 'stable' | 'beta' for the helpers below that take that union.
  const coreChannel: 'stable' | 'beta' = input.channel === 'nightly' ? 'beta' : input.channel
  const kindName = ar
    ? { regular: 'عادي', security: 'أمني', 'critical-security': 'أمني حرج' }[input.updateKind]
    : input.updateKind

  return [
    {
      key: 'verify',
      group: 'verify',
      label: t('settingsUpdates.facts.verify.label'),
      // `word()` rather than the raw algorithm: the Arabic line always printed the label ('SHA-256'),
      // and the English one now prints the same label instead of the bare 'sha256'.
      value:
        verification === 'apply'
          ? t('settingsUpdates.facts.verify.verified', {
              algorithm: word(updateHashAlgorithm()),
            })
          : t('settingsUpdates.facts.verify.aborts'),
      rule: 'platform-updater: verificationOutcome, PLAT-121',
    },
    {
      key: 'signature-retry',
      group: 'verify',
      label: t('settingsUpdates.facts.signatureRetry.label'),
      value: signatureRetryAllowed()
        ? t('settingsUpdates.facts.signatureRetry.retried')
        : t('settingsUpdates.facts.signatureRetry.never'),
      rule: 'platform-updater: signatureRetryAllowed, PLAT-587 rule 1',
    },
    {
      key: 'downgrade',
      group: 'verify',
      label: t('settingsUpdates.facts.downgrade.label', {
        offered: input.offeredVersion,
        running: input.runningVersion,
      }),
      value: accepted
        ? t('settingsUpdates.facts.downgrade.accepted')
        : t('settingsUpdates.facts.downgrade.rejected'),
      rule: 'platform-errors: updatePackageAccepted, PLAT-156 rule 3',
    },
    {
      key: 'session',
      group: 'apply',
      label: input.sessionActive
        ? pair('A session is open', 'توجد جلسة مفتوحة')
        : pair('No session open', 'لا توجد جلسة مفتوحة'),
      value: applyNow
        ? pair('Applies now.', 'يُطبَّق الآن.')
        : pair(
            `Waits: it applies when the session ends, without downloading again (${queuedApplyNeedsSecondDownload() ? 'a second download would be needed' : 'no second download'}), and the download itself may continue (${downloadAllowedDuringSession() ? 'it may' : 'it may not'}).`,
            `ينتظر: يُطبَّق عند انتهاء الجلسة دون تنزيل جديد (${queuedApplyNeedsSecondDownload() ? 'يلزم تنزيل ثانٍ' : 'لا يلزم تنزيل ثانٍ'})، ويمكن أن يستمر التنزيل نفسه (${downloadAllowedDuringSession() ? 'نعم' : 'لا'}).`,
          ),
      rule: 'platform-updater: canApplyUpdate, PLAT-124',
    },
    {
      key: 'metered',
      group: 'apply',
      label: input.metered
        ? pair('Metered connection', 'اتصال محدود الباقة')
        : pair('Unmetered connection', 'اتصال غير محدود الباقة'),
      value: backgroundDownloadAllowed(input.metered)
        ? pair('Background download runs.', 'يعمل التنزيل في الخلفية.')
        : pair('Held while the connection is metered.', 'يتوقف ما دام الاتصال محدود الباقة.'),
      rule: 'platform-updater: backgroundDownloadAllowed, PLAT-586 rule 4',
    },
    {
      key: 'delta',
      group: 'apply',
      label: pair('A delta that does not apply', 'تحديث جزئي لا ينطبق'),
      value:
        deltaOutcome(input.deltaApplies) === 'applied'
          ? pair('Applied.', 'يُطبَّق.')
          : pair('Falls back to the full download automatically.', 'يعود تلقائيًا إلى التنزيل الكامل.'),
      rule: 'platform-updater: deltaOutcome, PLAT-590 rule 1',
    },
    {
      key: 'corrupt-download',
      group: 'apply',
      label: pair(
        `Corrupt download, ${input.refetchesSoFar} re-fetch${input.refetchesSoFar === 1 ? '' : 'es'} so far`,
        `تنزيل تالف، عدد مرات إعادة الجلب حتى الآن: ${num(ar, input.refetchesSoFar)}`,
      ),
      value:
        corruptDownloadAction(input.refetchesSoFar) === 'refetch'
          ? pair('Discarded and fetched once more.', 'يُتجاهل ويُجلب مرة أخرى.')
          : pair('Surfaces the error instead of fetching again.', 'يُظهر الخطأ بدل أن يجلب من جديد.'),
      rule: 'platform-updater: corruptDownloadAction, PLAT-586 rule 2',
    },
    {
      key: 'retry-pause',
      group: 'apply',
      label: pair(
        `${input.failuresInARow} failure${input.failuresInARow === 1 ? '' : 's'} in a row`,
        `عدد الإخفاقات المتتالية: ${num(ar, input.failuresInARow)}`,
      ),
      value: autoRetryPaused(input.failuresInARow)
        ? pair(
            `Auto-retry pauses after ${FAILURE_PAUSE_THRESHOLD} in a row; the failure is named, not generic (${UPDATE_FAILURES.length} named states).`,
            `تتوقف إعادة المحاولة التلقائية بعد ${num(ar, FAILURE_PAUSE_THRESHOLD)} إخفاقات متتالية، ويُسمّى الإخفاق باسمه لا بعبارة عامة (${num(ar, UPDATE_FAILURES.length)} حالة مسمّاة).`,
          )
        : pair(
            `Auto-retry continues; it pauses after ${FAILURE_PAUSE_THRESHOLD} in a row.`,
            `تستمر إعادة المحاولة التلقائية، وتتوقف بعد ${num(ar, FAILURE_PAUSE_THRESHOLD)} إخفاقات متتالية.`,
          ),
      rule: 'platform-updater: autoRetryPaused, PLAT-128 rules 1 and 4',
    },
    {
      key: 'forced',
      group: 'apply',
      label: pair(`${input.updateKind} update`, `تحديث ${kindName}`),
      value: forcedUpdateAllowed(
        input.updateKind === 'critical-security' ? 'critical-security' : 'regular',
      )
        ? pair(
            `Applies at a ${forcedInstallPoint()}, explained plainly.`,
            `يُطبَّق عند ${word(forcedInstallPoint())} مع شرح بسيط.`,
          )
        : pair(
            `Never forced; it is offered. Deferral ${defer ? 'allowed' : 'refused'}${
              input.updateKind === 'security'
                ? ` (security updates escalate after ${SECURITY_DEFERRAL_WINDOW_DAYS} days)`
                : ''
            }.`,
            `لا يُفرض أبدًا، بل يُعرض. التأجيل ${defer ? 'مسموح' : 'مرفوض'}${
              input.updateKind === 'security'
                ? ` (تتصاعد التحديثات الأمنية بعد ${days(ar, SECURITY_DEFERRAL_WINDOW_DAYS)})`
                : ''
            }.`,
          ),
      rule: 'platform-updater: forcedUpdateAllowed, deferralAllowed, PLAT-588, PLAT-592',
    },
    {
      key: 'check-interval',
      group: 'apply',
      label: pair('When it looks for an update', 'متى يبحث عن تحديث'),
      value: pair(
        `At launch, then every ${HOURS} hours; never per keystroke.`,
        `عند التشغيل، ثم كل ${num(ar, HOURS)} ساعة، ولا يبحث أبدًا مع كل ضغطة مفتاح.`,
      ),
      rule: 'platform-updater: UPDATE_CHECK_INTERVAL_MS, PLAT-125 rule 4',
    },
    {
      key: 'notification',
      group: 'apply',
      label: pair('The ready notice', 'إشعار الجاهزية'),
      value: readyNotificationAllowed(String(input.offeredVersion), String(input.runningVersion))
        ? pair('Sent once for this version, not again.', 'يُرسل مرة واحدة لهذه النسخة، ولا يتكرر.')
        : pair('Already sent for this version.', 'أُرسل من قبل لهذه النسخة.'),
      rule: 'platform-updater: readyNotificationAllowed, PLAT-126 rule 2',
    },
    {
      key: 'data-safety',
      group: 'install',
      label: pair('A failed update and your data', 'تحديث فاشل وبياناتك'),
      value: failureLosesUserData()
        ? pair('Data is lost.', 'تضيع البيانات.')
        : pair(
            'Nothing is lost: the database and settings live outside the update slots.',
            'لا يضيع شيء: قاعدة البيانات والإعدادات خارج خانتي التحديث.',
          ),
      rule: 'platform-updater: failureLosesUserData, PLAT-128 rule 5',
    },
    {
      key: 'channels',
      group: 'install',
      label: pair(
        `The ${input.channel} channel`,
        `قناة ${nightly ? 'الإصدار الليلي' : 'الإصدار المستقر'}`,
      ),
      value: pair(
        `Data root ${channelDataRoot(coreChannel)}; ${channelsShareDataRoot() ? 'channels share data' : 'channels do not share data'}; its updater offers ${updaterOffersChannel(coreChannel, coreChannel) ? 'only its own builds' : 'every build'}.`,
        `جذر البيانات ${iso(ar, channelDataRoot(coreChannel))}؛ ${channelsShareDataRoot() ? 'القنوات تتشارك البيانات' : 'القنوات لا تتشارك البيانات'}؛ ومحدّثها يعرض ${updaterOffersChannel(coreChannel, coreChannel) ? 'إصداراته وحدها' : 'كل الإصدارات'}.`,
      ),
      rule: 'platform-install: channelDataRoot, PLAT-343',
    },
    {
      key: 'uninstall',
      group: 'install',
      label: pair('An uninstall', 'إلغاء التثبيت'),
      value: pair(
        `App data, caches, registrations and scheduled tasks go; exported files ${uninstallRemoves('user-exports') ? 'go too' : 'are never touched'}; ${uninstallSurveyAllowed() ? 'a survey opens' : 'no survey opens on its own'}.`,
        `تُحذف بيانات التطبيق والذاكرة المؤقتة والتسجيلات والمهام المجدولة؛ والملفات المُصدَّرة ${uninstallRemoves('user-exports') ? 'تُحذف أيضًا' : 'لا تُمَس أبدًا'}؛ و${uninstallSurveyAllowed() ? 'يُفتح استبيان' : 'لا يُفتح أي استبيان من تلقاء نفسه'}.`,
      ),
      rule: 'platform-install: uninstallRemoves, PLAT-342',
    },
    {
      key: 'first-run',
      group: 'install',
      label: pair('A first launch', 'التشغيل الأول'),
      value: pair(
        `${firstLaunchPermissionAskAllowed() ? 'Permissions are asked' : 'No permission is asked'}, signing in ${signInSkippable() ? 'can be skipped' : 'is required'}, ${firstRunCarouselAllowed() ? 'a carousel runs' : 'no carousel'}; the target is the first interaction within ${FIRST_INTERACTION_TARGET_MS / 1000} seconds.`,
        `${firstLaunchPermissionAskAllowed() ? 'تُطلب الأذونات' : 'لا تُطلب أي أذونات'}، وتسجيل الدخول ${signInSkippable() ? 'يمكن تخطيه' : 'مطلوب'}، و${firstRunCarouselAllowed() ? 'تظهر شاشات تعريفية' : 'لا شاشات تعريفية'}؛ والهدف أن يبدأ أول تفاعل خلال ${num(ar, FIRST_INTERACTION_TARGET_MS / 1000)} ثوانٍ.`,
      ),
      rule: 'platform-install: PLAT-341',
    },
    {
      key: 'size',
      group: 'install',
      label: pair('Install size', 'حجم التثبيت'),
      value: pair(
        `Budgets: ${BUNDLE_MB} MB mobile bundle, ${DESKTOP_MB} MB desktop installer, ${WEB_KB} KB compressed web shell. A release more than ${REGRESSION_PERCENT}% larger than the one before ${sizeRegressionFails(100, 150) ? 'fails the pipeline' : 'passes'}.`,
        `الحدود: ${num(ar, BUNDLE_MB)} ميغابايت لحزمة الجوال، و${num(ar, DESKTOP_MB)} ميغابايت لمثبّت سطح المكتب، و${num(ar, WEB_KB)} كيلوبايت لواجهة الويب المضغوطة. أي إصدار يزيد حجمه على الذي قبله بأكثر من ${num(ar, REGRESSION_PERCENT)}٪ ${sizeRegressionFails(100, 150) ? 'يفشل في خط البناء' : 'يمر'}.`,
      ),
      rule: 'platform-install: sizeRegressionFails, PLAT-340',
    },
    {
      key: 'partial-install',
      group: 'install',
      label: pair('An interrupted install', 'تثبيت انقطع'),
      value: pair(
        `${partialInstallAction('interrupted')} on interruption; a partial state found on the next launch offers ${partialInstallAction('detected-on-launch')}.`,
        `عند الانقطاع: ${word(partialInstallAction('interrupted'))}؛ وإذا وُجدت حالة ناقصة عند التشغيل التالي فيُعرض: ${word(partialInstallAction('detected-on-launch'))}.`,
      ),
      rule: 'platform-install: partialInstallAction, PLAT-858',
    },
    {
      key: 'integrity',
      group: 'install',
      label: pair('A tampered install', 'تثبيت جرى العبث به'),
      value: pair(
        `${installIntegrityVerdict(false)}: it refuses to run with a typed reason rather than a generic one.`,
        `${word(installIntegrityVerdict(false))}: يرفض التشغيل مع سبب محدد النوع بدل رسالة عامة.`,
      ),
      rule: 'platform-install: installIntegrityVerdict, PLAT-865 rule 2',
    },
    {
      key: 'going-back',
      group: 'install',
      label: pair('Going back to an older version', 'الرجوع إلى نسخة أقدم'),
      value: pair(
        `Warned before it completes where the data allows it (${downgradeAction(true)}), blocked where it does not (${downgradeAction(false)}); never silently corrupting data.`,
        `يُحذَّر قبل أن يكتمل حيث تسمح البيانات (${word(downgradeAction(true))})، ويُمنع حيث لا تسمح (${word(downgradeAction(false))})؛ ولا تتلف البيانات بصمت أبدًا.`,
      ),
      rule: 'platform-install: downgradeAction, PLAT-863 rule 2',
    },
    {
      key: 'reinstall',
      group: 'install',
      label: pair('Reinstalling after a full cleanup', 'إعادة التثبيت بعد تنظيف كامل'),
      value: pair(
        `${reinstallAfterFullCleanup()}: ${managedInstallSkipsFirstRun(true) ? 'a managed install may skip the consumer first run per policy' : 'first run always shows'}.`,
        `${word(reinstallAfterFullCleanup())}: ${managedInstallSkipsFirstRun(true) ? 'يجوز للتثبيت المُدار أن يتخطى التشغيل الأول الخاص بالأفراد بحسب السياسة' : 'يظهر التشغيل الأول دائمًا'}.`,
      ),
      rule: 'platform-install: reinstallAfterFullCleanup, PLAT-860, PLAT-864',
    },
    {
      key: 'cert',
      group: 'release',
      label: pair(
        `${input.certDaysRemaining} days on the signing certificate`,
        `المتبقي من شهادة التوقيع: ${days(ar, input.certDaysRemaining)}`,
      ),
      value: certExpiryAlert(input.certDaysRemaining)
        ? pair(
            `Alerts, at ${CERT_EXPIRY_ALERT_DAYS.join(', ')} days; renewal never changes the app's identity (${renewalChangesIdentity() ? 'it does' : 'it does not'}).`,
            `يُنبَّه عند بقاء ${CERT_EXPIRY_ALERT_DAYS.map((d) => num(ar, d)).join(' و')} (بالأيام)؛ والتجديد لا يغيّر هوية التطبيق أبدًا (${renewalChangesIdentity() ? 'يغيّرها' : 'لا يغيّرها'}).`,
          )
        : pair(
            `No alert yet; alerts start at ${CERT_EXPIRY_ALERT_DAYS[0]} days.`,
            `لا تنبيه بعد؛ يبدأ التنبيه عند بقاء ${days(ar, CERT_EXPIRY_ALERT_DAYS[0] ?? 0)}.`,
          ),
      rule: 'platform-release-edge: certExpiryAlert, PLAT-650',
    },
  ]
}

/**
 * The decisions that hold whatever the case is. These are about a release rather than about the
 * machine the page runs on, so they are stated as rules and not as an answer.
 */
export function standingUpdateRules(translator: Translator): UpdateFact[] {
  const ar = translator.locale === 'ar'
  // Nothing here has moved to the lane yet: its facts still use the pair helper, and `t` arrives
  // with the first of them.
  const pair = (en: string, arabic: string) => (ar ? arabic : en)
  const word = (state: string) => (ar ? (STATE_WORDS[state] ?? state) : state)
  return [
    {
      key: 'slots',
      group: 'apply',
      label: pair('Where an update lands', 'أين يُوضع التحديث'),
      value: pair(
        `In the inactive slot (${otherSlot('a')} while ${'a'} runs); promotion flips the pointer, and an unconfirmed boot rolls back to the slot that was running.`,
        `في الخانة غير النشطة (${iso(ar, otherSlot('a'))} بينما تعمل ${iso(ar, 'a')})؛ والترقية تبدّل المؤشر، وأي إقلاع غير مؤكَّد يعود إلى الخانة التي كانت تعمل.`,
      ),
      rule: 'platform-updater: otherSlot, bootReconcile, PLAT-122',
    },
    {
      key: 'android-variant',
      group: 'apply',
      label: pair('A device with no matching Android package', 'جهاز بلا حزمة أندرويد مطابقة'),
      value:
        selectApkVariant('arm64-v8a', ['armeabi-v7a']).kind === 'named-failure'
          ? pair(
              'A named failure, never an install built for another ABI.',
              'إخفاق مسمّى، ولا يُثبَّت أبدًا ما بُني لمعمارية معالج أخرى.',
            )
          : pair('Installs the matching variant.', 'تُثبَّت الحزمة المطابقة.'),
      rule: 'platform-updater: selectApkVariant, PLAT-125 rule 2',
    },
    {
      key: 'notarization',
      group: 'release',
      label: pair('Notarization and metadata', 'التوثيق والبيانات الوصفية'),
      value: pair(
        `Notarization is ${notarizationSkippable() ? 'skippable' : 'never skipped as a workaround'}; a metadata rejection ${metadataRejectionNeedsBuild() ? 'needs a new build' : 'is fixed without a new build where the store allows'}.`,
        `التوثيق ${notarizationSkippable() ? 'يمكن تخطيه' : 'لا يُتخطى أبدًا كحل بديل'}؛ ورفض البيانات الوصفية ${metadataRejectionNeedsBuild() ? 'يستلزم بناءً جديدًا' : 'يُصلح دون بناء جديد حيث يسمح المتجر'}.`,
      ),
      rule: 'platform-release-edge: PLAT-651, PLAT-652',
    },
    {
      key: 'sideload',
      group: 'release',
      label: pair('A sideloaded build', 'نسخة مثبّتة خارج المتجر'),
      value: pair(
        `${sideloadBuildUnsigned() ? 'Unsigned' : 'Signed and checksummed like a store build'}, differing only in ${sideloadDiffersFromStore().join(', ')}.`,
        `${sideloadBuildUnsigned() ? 'غير موقّعة' : 'موقّعة ومعها بصمة تحقق مثل نسخة المتجر'}، وتختلف فقط في ${sideloadDiffersFromStore().map(word).join('، ')}.`,
      ),
      rule: 'platform-release-edge: sideloadBuildUnsigned, PLAT-653',
    },
    {
      key: 'key-rotation',
      group: 'release',
      label: pair('Rotating a signing key', 'تدوير مفتاح التوقيع'),
      value: pair(
        `${rotationRehearsal()}: rehearsed before it touches a shipping channel.`,
        `${word(rotationRehearsal())}: يُجرَّب قبل أن يمس أي قناة منشورة.`,
      ),
      rule: 'platform-release-edge: rotationRehearsal, PLAT-654 rule 3',
    },
    {
      key: 'beta',
      group: 'release',
      label: pair('A beta build', 'نسخة تجريبية'),
      value: pair(
        `${betaReportsChannel() ? 'Reports its channel' : 'Hides its channel'} in diagnostics, and ships through ${enterpriseChannel()} for managed installs.`,
        `${betaReportsChannel() ? 'تذكر قناتها' : 'تُخفي قناتها'} في التشخيص، وتُوزَّع عبر ${word(enterpriseChannel())} للتثبيتات المُدارة.`,
      ),
      rule: 'platform-release-edge: betaReportsChannel, enterpriseChannel, PLAT-655, PLAT-656',
    },
    {
      key: 'notices',
      group: 'release',
      label: pair('Third-party notices', 'إشعارات الأطراف الثالثة'),
      value: pair(
        `Regenerated ${noticesSource()} - from the manifest, not by hand.`,
        `تُولَّد من جديد ${word(noticesSource())}، من قائمة الاعتمادات لا يدويًا.`,
      ),
      rule: 'platform-release-edge: noticesSource, PLAT-657 rule 2',
    },
  ]
}

/** Every line, in one text block, for a support report the person copies themselves. */
export function updateSummary(input: UpdateCase, translator: Translator): string {
  const ar = translator.locale === 'ar'
  const facts = [...updateFacts(input, translator), ...standingUpdateRules(translator)]
  return [
    ar
      ? 'ما تقرره طبقة المنصة بشأن التحديث'
      : 'What the platform layer decides about an update',
    ...facts.map((fact) => `${fact.label}: ${fact.value} (${fact.rule})`),
  ].join('\n')
}
