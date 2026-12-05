import { describe, expect, it } from 'vitest'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'
import { ar as baseArabic } from '../src/i18n/catalogs/ar'
import { formatMessage, hasPlural, validateMessage } from '../src/i18n/plural'

/**
 * Arabic count messages that were frozen in one grammatical form and now select on the count
 * (plural sweep, batch 1: the capture lanes; batch 2: l9 courses, social and tutor lanes; batch 3: l7 forms and site-nav; batch 4: l6 learning capture and reading lists). Each batch adds its keys here.
 */
const SWEPT = [
  'l6.chunks.overdue',
  'l6.epub.preflight.chapters',
  'l6.epub.preflight.scripts',
  'l6.footnotes.missing',
  'l6.importPreview.willSkipModels',
  'l6.importRejections.more',
  'l6.importUndo.confirm',
  'l6.ink.selected',
  'l6.lists.overdue',
  'l6.outline.notes',
  'l6.outline.searchCount',
  'l6.pace.estimated',
  'l6.pace.inDays',
  'l6.pace.past',
  'l6.rcopy.srcFieldCount',
  'l6.reader.chapterCount',
  'l6.reader.selected',
  'l6.rpage.glossTruncated',
  'l6.rules.previewHit',
  'l6.rules.undoDone',
  'l6.searchSession.count',
  'l6.searchSession.excluded.count',
  'l6.studyTimer.corrected',
  'l6.studyTimer.intervals',
  'l6.studyTimer.minutes',
  'l6.studyTimer.total',
  'l7.backfill.confirm',
  'l7.backfill.count',
  'l7.backfill.quota',
  'l7.fileField.more',
  'l7.forms.list.responses.one',
  'l7.forms.list.responses.other',
  'l7.forms.opening.toGo.days',
  'l7.forms.opening.toGo.hours',
  'l7.forms.opening.toGo.minutes',
  'l7.forms.paste.added',
  'l7.forms.paste.confirm',
  'l7.forms.paste.preview',
  'l7.forms.rating.summary.line',
  'l7.noscript.site.search.partial',
  'l7.ov.missed',
  'l7.ov.notice.failing',
  'l7.ov.streak',
  'l7.siteReview.count',
  'l7.sites.lang.gaps.count',
  'l9.ask.err.paused',
  'l9.catalogue.count',
  'l9.collections.count',
  'l9.community.cards',
  'l9.community.reportCount',
  'l9.counter.mine',
  'l9.counter.minutesValue',
  'l9.counter.theirs',
  'l9.decks.cards',
  'l9.decks.skipped',
  'l9.exam.limit.some',
  'l9.leaving.closedNotice',
  'l9.lifecycle.stopped',
  'l9.messages.thread',
  'l9.outline.import.diff.added',
  'l9.outline.import.diff.moved',
  'l9.outline.import.diff.recounted',
  'l9.outline.import.diff.removed',
  'l9.outline.import.diff.renamed',
  'l9.outline.progress.summary',
  'l9.outline.search.matches',
  'l9.pm.change',
  'l9.pm.saved',
  'l9.presence.count',
  'l9.presence.rest',
  'l9.preview.unit.count',
  'l9.raid.resultMembers',
  'l9.ratings.summary',
  'l9.recert.batches',
  'l9.recert.intro',
  'l9.recert.skipped',
  'l9.shared.hours',
  'l9.shared.lessons',
  'l9.sheet.hours',
  'l9.sheet.lessons',
  'l9.statement.paused',
  'l9.tutor.find.others',
  'l9.waitlist.admitted',
  'l9.waitlist.count',
  'l9.waitlist.noLimit',
  'capdg.matches',
  'capdg.total',
  'caporg.ageDays',
  'caporg.archiveDone',
  'caporg.bulkDone',
  'caporg.folderDone',
  'caporg.linksAdd',
  'caporg.linksAdded',
  'caporg.linksSkipped',
  'caporg.mergeCount',
  'caporg.mergeDaysLeft',
  'caporg.mergeDone',
  'caporg.restored',
  'caporg.selected',
  'caporg.splitDone',
  'caporg.tagCount',
  'caporg.tagDone',
  'capsrc.captureCount',
  'capsrc.dupes',
  'capture.a11y.sheet.shareTarget',
  'capture.audio.retentionSummary',
  'capture.digest.sentence',
  'capture.drop.queued',
  'capture.files.done',
  'capture.files.preview',
  'capture.files.skipped',
  'capture.mail.held',
  'capture.share.handoff.dropped',
  'capture.share.waiting',
  'capture.template.previewCut',
  's4n.commute.doneBody',
  's4n.dyn.cycle',
  's4n.dyn.s0',
  's4n.dyn.synced',
  's4n.tasks.count',
  's4n.tasks.openN',
  's4n.weekly.lapses',
  's4n.workload.avg',
  's4n.workload.forecastTitle',
  's4n.workload.pending',
  's4n.workload.perDay',
  's4n.workload.range',
  's4n.workload.resched2',

  's4q.cards',
  's4q.cc.calibrated',
  's4q.cf.themes',
  's4q.cf.traps',
  's4q.chars',
  's4q.dd.halfLife',
  's4q.deckN',
  's4q.eq.predictions',
  's4q.eq.triads',
  's4q.eq.unresolved',
  's4q.exportCards',
  's4q.initS',
  's4q.nodes',
  's54.concept-inspector.dependents-count',
  's54.concept-inspector.prereqs',
  's54.concept-schema.anomaly-many',
  's54.concept-schema.props',
  's54.loadflow.capacity',
  's54.loadflow.chunks',
  's54.loadflow.headroom',
  's54.loadflow.overload',
  'vaultitems.csv.confirm',
  'vaultitems.csv.done',
  'vaultitems.csv.stopped',
  'exam.content.import.done',
  'exam.content.import.doneProfile',
  'exam.content.resume.recovered',
  'exam.dates.daysLeft',
  'exam.dates.passed',
  'exam.dispute.regradedBody',
  'exam.error.section_minutes_not_total',
  'exam.error.section_minutes_over_total',
  'exam.history.sittings',
  'exam.history.total',
  'exam.profiles.questions',
  'exam.result.late',
  'exam.sitting.flagged',
  'diagnostics.capacity.contract.values',
  'diagnostics.corruption-count',
  'diagnostics.corruption-count-mismatch',
  'diagnostics.corruption-duplicate-row',
  'diagnostics.corruption-foreign-key',
  'diagnostics.corruption-unknown-page',
  'diagnostics.estimate.prune',
  'diagnostics.estimate.rebuild',
  'diagnostics.pruned',
  'diagnostics.quarantine',
  'diagnostics.table.caption',

  'arena.bestiary.bossWins',
  'arena.bestiary.runs',
  'arena.record.deckRuns',
  'arena.progress.heatmapAria',
  'arena.settlement.badgesMany',
  'arena.settlement.badgesOne',
  'arena.setup.challengeCount',
  'arena.setup.deckDue',
  'history.cleanup-confirm',
  'history.cleanup-done',
  'history.cleanup-plan',
  'history.company.waiting',
  'history.repair-done',
  'history.retention.confirm-body',
  'history.retention.cost',
  'history.retention.days',
  'history.retention.last-purge',
  'history.retention.saved-freed',
  'history.retention.usage',
  'capture.console.attempts',
  'capture.ext.options.clips',
  'capture.ext.options.removedAll',
  'capture.ext.popup.staleMany',
  'capture.mail.abuse',
  'capture.mail.heldNotice',
  'capture.mail.heldNoticeOne',
  'capture.mail.ruleItems',
  'capture.settings.resetConfirm',
  'marketplace.preview.body',
  'marketplace.queue.age',
  'marketplace.queue.ageOne',
  'marketplace.queue.intro',
  'marketplace.queue.reports',
  'marketplace.queue.takedown.confirmBody',
  'marketplace.queue.takedown.noteHint',
  'marketplace.results.count',
  's57.interleavinghud.10',
  's57.interleavinghud.12',
  's57.toulminhud.30',
  's4.el.analytics.heatmap.cell',
  's4.el.analytics.hour.rate',
  's4.el.analytics.hour.sparse',
  's4.el.analytics.timeOfDay.cell',
  's4.el.backup.feedback.mergeSummary.rescheduled',
  's4.el.backup.restore.mergeDone.rescheduled',
  'cards.browser.applied',
  'cards.browser.preview.coverage',
  'cards.browser.preview.missing',
  'cards.browser.preview.skipped',
  'cards.browser.preview.title',
  'cards.browser.preview.unchanged',
  'cards.browser.total',
  'cards.browser.totalFloor',
  'cards.browser.undo.skipped',
  'cards.browser.undone',
  'collab.find.count',
  'collab.find.countCollapsed',
  'collab.presence.devices',
  'collab.presence.stack-label',
  'collab.presence.tabs',
  'collab.search.export.left-out',
  'collab.search.export.too-many',
  'planner.day.blocksCount',
  'planner.day.closeDeferred',
  'planner.day.closeFlagged',
  'planner.day.closeReplanDone',
  'planner.day.conflictBanner',
  'planner.day.conflictUnresolved',
  'planner.day.energyNeeds',
  'planner.day.energyUnplaced',
  'planner.day.windowDeferred',
  'focus.block.limit',
  'focus.countdown.aria',
  'focus.history.confirmRange',
  'focus.history.minutes',
  'focus.history.week',
  'focus.wrapup.away',
  'focus.wrapup.breaksLine',
  'focus.wrapup.minutesValue',
]

const arabic = (key: string): string => {
  for (const lane of Object.values(LANE_FILES))
    if (lane.ar[key] !== undefined) return lane.ar[key] as string
  // Some swept keys live in the base Arabic catalog rather than a lane file.
  if (baseArabic[key] !== undefined) return baseArabic[key] as string
  throw new Error(`no Arabic for ${key}`)
}
const say = (key: string, n: number, extra: Record<string, string | number> = {}) => {
  const template = arabic(key)
  const params: Record<string, string | number> = { n, count: n, total: n, ...extra }
  // Every other placeholder (a date, a version, a second count) gets a stand-in so none is left raw.
  for (const m of template.matchAll(/\{(\w+)/g)) if (m[1] && !(m[1] in params)) params[m[1]] = 7
  return formatMessage(template, params, 'ar').replace(/[\u2066-\u2069]/g, '')
}

describe('swept Arabic count messages', () => {
  it.each(SWEPT)('%s selects on its count and renders cleanly at every category', (key) => {
    const template = arabic(key)
    expect(hasPlural(template)).toBe(true)
    expect(validateMessage('ar', template)).toEqual([])
    for (const n of [0, 1, 2, 3, 10, 11, 100]) {
      const out = say(key, n, { name: 'x', size: '1MB', oldestDays: 5 })
      expect(out, `${key} at ${n}`).not.toMatch(/[{}#]/)
      expect(out.trim(), `${key} at ${n}`).not.toBe('')
    }
  })

  it('uses the singular without tanwin from 100 up and the accusative for 11 to 99', () => {
    expect(say('l9.shared.lessons', 11)).toBe('11 درسًا')
    expect(say('l9.shared.lessons', 99)).toBe('99 درسًا')
    expect(say('l9.shared.lessons', 100)).toBe('100 درس')
    expect(say('l7.forms.paste.added', 11)).toBe('أُضيف 11 حقلًا.')
    expect(say('l7.forms.paste.added', 100)).toBe('أُضيف 100 حقل.')
  })

  it('agrees the noun in the l6 lanes', () => {
    expect(say('l6.pace.inDays', 2)).toBe('الامتحان بعد يومين')
    expect(say('l6.pace.inDays', 11)).toBe('الامتحان بعد 11 يومًا')
    expect(say('l6.studyTimer.total', 1)).toBe('درست دقيقة واحدة اليوم.')
    expect(say('l6.outline.notes', 100)).toBe('100 ملاحظة')
  })

  it('agrees the noun in the l9 lanes at 1, 2, 3 and 11', () => {
    expect(say('l9.catalogue.count', 2)).toBe('دورتان')
    expect(say('l9.catalogue.count', 11)).toBe('11 دورة')
    expect(say('l9.counter.minutesValue', 2)).toBe('دقيقتان')
    expect(say('l9.counter.minutesValue', 5)).toBe('5 دقائق')
    expect(say('l9.messages.thread', 1)).toBe('السلسلة · رد واحد')
  })

  it('agrees the noun with the number at the edges a reader notices', () => {
    expect(say('capdg.total', 1)).toBe('لقطة واحدة')
    expect(say('capdg.total', 2)).toBe('لقطتان')
    expect(say('capdg.total', 3)).toBe('3 لقطات')
    expect(say('capdg.total', 10)).toBe('10 لقطات')
    expect(say('capdg.total', 11)).toBe('11 لقطة')
    expect(say('caporg.archiveDone', 2)).toBe('تمت أرشفة لقطتين. لم يُحذف شيء.')
    expect(say('capture.mail.held', 2)).toBe('رسالتان محتجزتان.')
    expect(say('capture.files.skipped', 11)).toBe('تم تخطي 11 ملفًا.')
  })
  it('agrees the noun in the s4n, s4q, s54 and vault import lanes', () => {
    expect(say('s4n.tasks.count', 2)).toBe('مهمتان')
    expect(say('s4n.tasks.count', 11)).toBe('11 مهمة')
    expect(say('s4n.workload.forecastTitle', 2)).toBe('توقعات يومين')
    expect(say('s4n.workload.forecastTitle', 100)).toBe('توقعات 100 يوم')
    expect(say('s4q.chars', 3)).toBe('3 أحرف')
    expect(say('s4q.chars', 11)).toBe('11 حرفًا')
    expect(say('s4q.exportCards', 2)).toBe('تصدير بطاقتين إلى نظام المراجعة')
    expect(say('s54.loadflow.headroom', 2)).toBe('متسع كتلتين')
    expect(say('vaultitems.csv.done', 1)).toBe('تم استيراد عنصر واحد.')
    expect(say('vaultitems.csv.done', 100)).toBe('تم استيراد 100 عنصر.')
  })
  it('agrees the noun in the exam and diagnostics lanes', () => {
    expect(say('exam.profiles.questions', 2)).toBe('سؤالان')
    expect(say('exam.profiles.questions', 11)).toBe('11 سؤالًا')
    expect(say('exam.dates.daysLeft', 2)).toBe('تبقى يومان')
    expect(say('exam.dates.passed', 2)).toBe('منذ يومين')
    expect(say('exam.result.late', 2)).toBe('وصلت إجابتان بعد النهاية ولم تُحتسبا.')
    expect(say('diagnostics.pruned', 3)).toBe('أزيلت 3 صفوف')
    expect(say('diagnostics.pruned', 11)).toBe('أزيل 11 صفًا')
    expect(say('diagnostics.corruption-foreign-key', 2)).toBe('صفان يفشلان في مفتاح خارجي')
    expect(say('diagnostics.estimate.rebuild', 2)).toBe('يبني صفحتين')
  })
  it('agrees the noun in the arena, history, capture and marketplace lanes', () => {
    expect(say('arena.bestiary.runs', 2)).toBe('جولتان')
    expect(say('arena.progress.heatmapAria', 2)).toBe('نشاط الساحة خلال آخر يومين')
    expect(say('history.cleanup-done', 2)).toBe('حُذف إصداران قديمان.')
    expect(say('history.cleanup-done', 11)).toBe('حُذف 11 إصدارًا قديمًا.')
    expect(say('history.retention.days', 100)).toBe('احتفظ لمدة 100 يوم')
    expect(say('capture.mail.abuse', 2)).toBe('رُفضت رسالتان في آخر يوم.')
    expect(say('capture.ext.options.clips', 3)).toBe('3 مقتطفات')
    expect(say('marketplace.queue.reports', 2)).toBe('إبلاغان')
    expect(say('marketplace.queue.takedown.noteHint', 2)).toBe('الإنزال يحتاج حرفين على الأقل.')
  })
  it('agrees the noun in the s57, s4, cards and collab lanes', () => {
    expect(say('s57.toulminhud.30', 2)).toBe('ثغرتان جدليتان مكتشفتان')
    expect(say('cards.browser.applied', 2)).toBe('تم تغيير بطاقتين.')
    expect(say('cards.browser.undone', 11)).toBe('أُعيدت 11 بطاقة.')
    expect(say('cards.browser.preview.coverage', 2)).toBe(
      'سيتغيّر 7 من بطاقتين تشملهما هذه العملية.',
    )
    expect(say('collab.presence.tabs', 2)).toBe('علامتا تبويب')
    expect(say('collab.search.export.too-many', 2)).toContain('على صفين')
  })
  it('agrees the noun in the l11b planner day', () => {
    expect(say('planner.day.blocksCount', 1)).toMatch(/^كتلة واحدة، /)
    expect(say('planner.day.blocksCount', 2)).toMatch(/^كتلتان، /)
    expect(say('planner.day.blocksCount', 11)).toMatch(/^11 كتلةً، /)
    expect(say('planner.day.blocksCount', 100)).toMatch(/^100 كتلة، /)
    expect(say('planner.day.conflictBanner', 1)).toBe('انتقلت كتلة واحدة بعيدًا عن وقت مشغول')
    expect(say('planner.day.conflictBanner', 2)).toBe('انتقلت كتلتان بعيدًا عن وقت مشغول')
    expect(say('planner.day.conflictBanner', 11)).toBe('انتقلت 11 كتلةً بعيدًا عن وقت مشغول')
    expect(say('planner.day.conflictBanner', 100)).toBe('انتقلت 100 كتلة بعيدًا عن وقت مشغول')
    expect(say('planner.day.conflictUnresolved', 2)).toBe('كتلتان لم تجدا مكانًا بديلًا')
    expect(say('planner.day.conflictUnresolved', 11)).toBe('11 كتلةً لم تجد مكانًا بديلًا')
    expect(say('planner.day.conflictUnresolved', 100)).toBe('100 كتلة لم تجد مكانًا بديلًا')
    expect(say('planner.day.closeDeferred', 2)).toBe('عنصران لا يناسبان الوقت وانتقلا إلى الغد')
    expect(say('planner.day.closeDeferred', 11)).toBe('11 عنصرًا لا يناسب الوقت وانتقل إلى الغد')
    expect(say('planner.day.closeDeferred', 100)).toBe('100 عنصر لا يناسب الوقت وانتقل إلى الغد')
    expect(say('planner.day.closeReplanDone', 2)).toBe(
      'الترتيب الجديد جاهز: عنصران يناسبان الوقت الباقي.',
    )
    expect(say('planner.day.closeReplanDone', 11)).toBe(
      'الترتيب الجديد جاهز: 11 عنصرًا يناسب الوقت الباقي.',
    )
    expect(say('planner.day.closeReplanDone', 100)).toBe(
      'الترتيب الجديد جاهز: 100 عنصر يناسب الوقت الباقي.',
    )
    expect(say('planner.day.closeFlagged', 1)).toBe('رُحّل مرة واحدة: جزّئه أو استغن عنه')
    expect(say('planner.day.closeFlagged', 2)).toBe('رُحّل مرتين: جزّئه أو استغن عنه')
    expect(say('planner.day.closeFlagged', 100)).toBe('رُحّل 100 مرة: جزّئه أو استغن عنه')
    expect(say('planner.day.energyNeeds', 1)).toBe('قيّم جلسة واحدة أخرى ليبدأ المنحنى بضبط نفسه.')
    expect(say('planner.day.energyNeeds', 2)).toBe('قيّم جلستين أخريين ليبدأ المنحنى بضبط نفسه.')
    expect(say('planner.day.energyNeeds', 11)).toBe('قيّم 11 جلسةً أخرى ليبدأ المنحنى بضبط نفسه.')
    expect(say('planner.day.energyNeeds', 100)).toBe('قيّم 100 جلسة أخرى ليبدأ المنحنى بضبط نفسه.')
    expect(say('planner.day.energyUnplaced', 2)).toBe(
      'عنصران لم يجدا مكانًا في الدقائق الحرة اليوم',
    )
    expect(say('planner.day.energyUnplaced', 11)).toBe(
      '11 عنصرًا لم يجد مكانًا في الدقائق الحرة اليوم',
    )
    expect(say('planner.day.energyUnplaced', 100)).toBe(
      '100 عنصر لم يجد مكانًا في الدقائق الحرة اليوم',
    )
    expect(say('planner.day.windowDeferred', 2)).toBe('انتقل عنصران إلى 7')
    expect(say('planner.day.windowDeferred', 11)).toBe('انتقل 11 عنصرًا إلى 7')
    expect(say('planner.day.windowDeferred', 100)).toBe('انتقل 100 عنصر إلى 7')
  })
  it('agrees the noun in the focus timer and history', () => {
    expect(say('focus.block.limit', 0)).toBe('لا مواقع على هذه القائمة')
    expect(say('focus.block.limit', 1)).toBe('يمكنك الاحتفاظ بموقع واحد في هذه القائمة.')
    expect(say('focus.block.limit', 2)).toBe('يمكنك الاحتفاظ بموقعين في هذه القائمة.')
    expect(say('focus.block.limit', 3)).toBe('يمكنك الاحتفاظ بما يصل إلى 3 مواقع في هذه القائمة.')
    expect(say('focus.block.limit', 11)).toBe(
      'يمكنك الاحتفاظ بما يصل إلى 11 موقعًا في هذه القائمة.',
    )
    expect(say('focus.block.limit', 100)).toBe(
      'يمكنك الاحتفاظ بما يصل إلى 100 موقع في هذه القائمة.',
    )
    expect(say('focus.countdown.aria', 0)).toBe('يبدأ الآن')
    expect(say('focus.countdown.aria', 1)).toBe('يبدأ بعد ثانية واحدة')
    expect(say('focus.countdown.aria', 2)).toBe('يبدأ بعد ثانيتين')
    expect(say('focus.countdown.aria', 11)).toBe('يبدأ بعد 11 ثانيةً')
    expect(say('focus.countdown.aria', 100)).toBe('يبدأ بعد 100 ثانية')
    expect(say('focus.wrapup.minutesValue', 0)).toBe('أقل من دقيقة')
    expect(say('focus.wrapup.minutesValue', 1)).toBe('دقيقة واحدة')
    expect(say('focus.wrapup.minutesValue', 2)).toBe('دقيقتان')
    expect(say('focus.wrapup.minutesValue', 11)).toBe('11 دقيقةً')
    expect(say('focus.wrapup.minutesValue', 100)).toBe('100 دقيقة')
    expect(say('focus.history.minutes', 2)).toBe('دقيقتان')
    expect(say('focus.history.minutes', 11)).toBe('11 دقيقةً')
    expect(say('focus.wrapup.breaksLine', 0)).toBe('لا استراحات، 7 دقيقة')
    expect(say('focus.wrapup.breaksLine', 1)).toBe('استراحة واحدة، 7 دقيقة')
    expect(say('focus.wrapup.breaksLine', 2)).toBe('استراحتان، 7 دقيقة')
    expect(say('focus.wrapup.breaksLine', 11)).toBe('11 استراحةً، 7 دقيقة')
    expect(say('focus.wrapup.breaksLine', 100)).toBe('100 استراحة، 7 دقيقة')
    expect(say('focus.wrapup.away', 0)).toBe('بلا غياب، 7 إجمالاً')
    expect(say('focus.wrapup.away', 2)).toBe('غياب مرتين، 7 إجمالاً')
    expect(say('focus.wrapup.away', 11)).toBe('غياب 11 مرةً، 7 إجمالاً')
    expect(say('focus.wrapup.away', 100)).toBe('غياب 100 مرة، 7 إجمالاً')
    expect(say('focus.history.week', 0)).toBe('هذا الأسبوع: 7 دقيقة دون جلسات')
    expect(say('focus.history.week', 2)).toBe('هذا الأسبوع: 7 دقيقة في جلستين')
    expect(say('focus.history.week', 11)).toBe('هذا الأسبوع: 7 دقيقة في 11 جلسةً')
    expect(say('focus.history.week', 100)).toBe('هذا الأسبوع: 7 دقيقة في 100 جلسة')
    expect(say('focus.history.confirmRange', 0)).toBe(
      'لا جلسات في هذا النطاق؟ الحذف نهائي ولا يمكن التراجع عنه.',
    )
    expect(say('focus.history.confirmRange', 2)).toBe(
      'حذف جلستين في هذا النطاق؟ الحذف نهائي ولا يمكن التراجع عنه.',
    )
    expect(say('focus.history.confirmRange', 11)).toBe(
      'حذف 11 جلسةً في هذا النطاق؟ الحذف نهائي ولا يمكن التراجع عنه.',
    )
    expect(say('focus.history.confirmRange', 100)).toBe(
      'حذف 100 جلسة في هذا النطاق؟ الحذف نهائي ولا يمكن التراجع عنه.',
    )
  })
})
