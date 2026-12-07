import { describe, expect, it } from 'vitest'
import { ar as fullArabic } from '../src/i18n/catalogs/ar'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'
import { formatMessage, hasPlural, validateMessage } from '../src/i18n/plural'

/**
 * Arabic count messages that were frozen in one grammatical form and now select on the count
 * (plural sweep, batch 1: the capture lanes; batch 2: l9 courses, social and tutor lanes; batch 3: l7 forms and site-nav; batch 4: l6 learning capture and reading lists; batch 5: the nine lanes planner, l11b, l6b, designer, designerPanels, focus, studios, template, vault; batch 6: the l5 security-vault lane). Each batch adds its keys here.
 */
const SWEPT = [
  'a11.weakness.forecast.calloutBody',
  'a11.weaknessHistory.threshold',
  'a11y.panel.total',
  'ambient.prefs.flashHint',
  'ambient.preset.body',
  'ambient.quality.budget',
  'arena.bestiary.bossWins',
  'arena.bestiary.runs',
  'arena.nemesis.redeemedDetail',
  'arena.nemesis.sample',
  'arena.progress.heatmapAria',
  'arena.record.deckRuns',
  'arena.settlement.badgesMany',
  'arena.settlement.badgesOne',
  'arena.setup.challengeCount',
  'arena.setup.deckDue',
  'audit.count',
  'automation.usage.enableRefused',
  'automation.usage.enabledCount',
  'backup.restore.summary',
  'backup.run.verified',
  'backup.workspace.restored',
  'backup.workspace.verified',
  'billing.usage.automation.enabled',
  'billing.usage.automation.unreadable',
  'breathing.minutesValue',
  'c6.digest.retry',
  'canvas.minimap.summary',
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
  'capture.a11y.result.cut',
  'capture.a11y.sheet.destination',
  'capture.a11y.sheet.shareTarget',
  'capture.audio.retentionSummary',
  'capture.camera.batchFailed',
  'capture.camera.batchQueued',
  'capture.camera.batchSaved',
  'capture.console.attempts',
  'capture.conversion.counts',
  'capture.dictation.trimmed',
  'capture.digest.sentence',
  'capture.drop.hint',
  'capture.drop.queued',
  'capture.ext.options.clips',
  'capture.ext.options.removedAll',
  'capture.ext.popup.staleMany',
  'capture.files.done',
  'capture.files.preview',
  'capture.files.skipped',
  'capture.mail.abuse',
  'capture.mail.aliasLimit',
  'capture.mail.held',
  'capture.mail.heldNotice',
  'capture.mail.heldNoticeOne',
  'capture.mail.ruleItems',
  'capture.mail.usage',
  'capture.selection.trimmed',
  'capture.settings.resetConfirm',
  'capture.share.handoff.dropped',
  'capture.share.refuse.tooManyFiles',
  'capture.share.waiting',
  'capture.template.previewCut',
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
  'chunks.fold.outOfRange',
  'cognitive.prefs.steps.hintMet',
  'cognitive.prefs.steps.hintOver',
  'collab.find.count',
  'collab.find.countCollapsed',
  'collab.presence.devices',
  'collab.presence.stack-label',
  'collab.presence.tabs',
  'collab.search.export.left-out',
  'collab.search.export.too-many',
  'collections.count',
  'collections.hidden',
  'collections.removed',
  'comments.bulk.confirm',
  'contextVariability.audit.summary',
  'contextVariability.goals.more',
  'contextVariability.rate.reviews',
  'contextVariability.transfer.result',
  'dash.loop.ofTarget',
  'dash.loop.pastTarget',
  'database.bulk.review',
  'database.grid.confirmBody',
  'database.grid.confirmTitle',
  'database.grid.filled',
  'database.grid.pasted',
  'database.importNew.done',
  'database.importNew.warnings',
  'database.markdown.commit',
  'database.markdown.done',
  'database.markdown.preview',
  'database.notion.skipped',
  'database.transfer.auditLine',
  'database.transfer.pasteLarge',
  'database.transfer.runLine',
  'database.transfer.undone',
  'database.xlsx.warn.error_cell',
  'database.xlsx.warn.fake_leap_day',
  'database.xlsx.warn.merged',
  'designer.checklist.full',
  'designer.code.limit',
  'designer.find.results',
  'designer.footer.limit',
  'designer.history.config',
  'designer.history.undid',
  'designer.links.full',
  'designer.long.full',
  'designer.long.help',
  'designer.selection.count',
  'designer.validation.saveBlocked',
  'designerPanels.a11y.advisory',
  'designerPanels.a11y.blocking',
  'designerPanels.history.queue',
  'designerPanels.lint.errors',
  'designerPanels.lint.repaired',
  'designerPanels.lint.warnings',
  'designerPanels.print.pages',
  'designerPanels.publishBlocked',
  'designerPanels.widgets',
  'detox.progress',
  'diagnostics.announce.done',
  'diagnostics.capacity.contract.values',
  'diagnostics.corruption-count',
  'diagnostics.corruption-count-mismatch',
  'diagnostics.corruption-duplicate-row',
  'diagnostics.corruption-foreign-key',
  'diagnostics.corruption-unknown-page',
  'diagnostics.estimate.prune',
  'diagnostics.estimate.rebuild',
  'diagnostics.integrity.confirm.all',
  'diagnostics.integrity.confirm.one',
  'diagnostics.pruned',
  'diagnostics.quarantine',
  'diagnostics.rebuild-done',
  'diagnostics.repair-done',
  'diagnostics.space.backup.line',
  'diagnostics.space.family.row',
  'diagnostics.stale',
  'diagnostics.table.caption',
  'duplicate.done',
  'exam.content.import.done',
  'exam.content.import.doneProfile',
  'exam.content.import.profileSummary',
  'exam.content.resume.recovered',
  'exam.content.templates.meta',
  'exam.dates.daysLeft',
  'exam.dates.passed',
  'exam.dispute.regradedBody',
  'exam.error.section_minutes_not_total',
  'exam.error.section_minutes_over_total',
  'exam.history.scale',
  'exam.history.sittings',
  'exam.history.total',
  'exam.insights.trendDelta',
  'exam.profiles.questions',
  'exam.result.late',
  'exam.sitting.flagged',
  'focus.block.limit',
  'focus.countdown.aria',
  'focus.history.confirmRange',
  'focus.history.minutes',
  'focus.history.week',
  'focus.wrapup.away',
  'focus.wrapup.breaksLine',
  'focus.wrapup.minutesValue',
  'graph.filter.cap',
  'graph.groups.cap',
  'graph.history.counts',
  'graph.insights.min-pages',
  'graph.local.counts',
  'graph.path.too-far',
  'graph.presets.cap',
  'guest.badge',
  'habits.insights.repair',
  'habits.insights.trendDown',
  'habits.insights.trendUp',
  'habits.practice.removed',
  'health.count.old',
  'health.count.reused',
  'health.count.weak',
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
  'iiStudio.projection.referenceMedian',
  'iiStudio.projection.streak',
  'index.build.done',
  'index.build.estimate',
  'index.build.progress',
  'index.build.summary',
  'insight.bridge-page.number',
  'insight.cluster-growth.number',
  'insight.page-with-no-links.number',
  'l11b.goal.suggestion',
  'l11b.note.tooLong',
  'l11b.print.partial',
  'l11b.print.range.passes',
  'l11b.replace.announce.ran',
  'l11b.replace.ran',
  'l11b.replace.run',
  'l11b.selection.part.decks',
  'l11b.selection.part.minLapses',
  'l11b.selection.part.states',
  'l11b.versions.cap',
  'l18.inbox.counts',
  'l18.inbox.note.inserted',
  'l6.automation.usageItems',
  'l6.cardHistory.summary',
  'l6.catchUp.body',
  'l6.catchUp.older',
  'l6.chunks.overdue',
  'l6.deckOptions.errInterval',
  'l6.deckOptions.maxIntervalHint',
  'l6.epub.preflight.chapters',
  'l6.epub.preflight.images',
  'l6.epub.preflight.scripts',
  'l6.focus.held',
  'l6.footnotes.missing',
  'l6.idle.autoEnded',
  'l6.importPreview.willSkipModels',
  'l6.importRejections.more',
  'l6.importUndo.confirm',
  'l6.importUndo.errClosed',
  'l6.ink.presetError',
  'l6.ink.regions.suggestion',
  'l6.ink.selected',
  'l6.lists.overdue',
  'l6.mix.refused.atCap',
  'l6.outline.notes',
  'l6.outline.searchCount',
  'l6.pace.estimated',
  'l6.pace.inDays',
  'l6.pace.past',
  'l6.rcopy.hlSkippedCap',
  'l6.rcopy.srcDeleteIntro',
  'l6.rcopy.srcFieldCount',
  'l6.reader.chapterCount',
  'l6.reader.noMatches',
  'l6.reader.selected',
  'l6.retention.removed',
  'l6.rpage.ambientNote',
  'l6.rpage.glossTruncated',
  'l6.rpage.threshold',
  'l6.rpage.youtubeHint',
  'l6.rules.errLimit',
  'l6.rules.errTooLong',
  'l6.rules.preview',
  'l6.rules.previewHit',
  'l6.rules.previewNone',
  'l6.rules.undoDone',
  'l6.savedSearch.errNameLong',
  'l6.savedSearch.errQueryLong',
  'l6.savedSearch.namePlaceholder',
  'l6.searchSession.count',
  'l6.searchSession.excluded.count',
  'l6.searchSession.size.tooHigh',
  'l6.studyTimer.corrected',
  'l6.studyTimer.intervals',
  'l6.studyTimer.minutes',
  'l6.studyTimer.openFor.days',
  'l6.studyTimer.openFor.hours',
  'l6.studyTimer.openFor.minutes',
  'l6.studyTimer.total',
  'l6b.nav.slot.marks',
  'l6b.notes.notice.exported',
  'l6b.progress.notice.exported',
  'l6b.retention.skipped',
  'l6b.selection.characters',
  'l6b.selection.pieces',
  'l6d.ann.markersNotFocusable',
  'l6d.ann.quoteLimit',
  'l6d.cite.exportForeground',
  'l6d.cite.limit',
  'l6d.cite.tooLong',
  'l6d.layout.notesHere',
  'l6d.speak.sentences',
  'l6d.words.searchCounts',
  'l6d.words.unknownCount',
  'l7.admin.danger.delete.pending',
  'l7.admin.members.endDate.warn',
  'l7.admin.plan.current.freshness',
  'l7.backfill.confirm',
  'l7.backfill.count',
  'l7.backfill.quota',
  'l7.decks.bulk.detected',
  'l7.decks.cloze.detected',
  'l7.decks.count.all',
  'l7.decks.count.box',
  'l7.decks.fsrs.needMore',
  'l7.decks.variants.count',
  'l7.export.audit.done',
  'l7.export.history.row',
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
  'l7.forms.responses.count.one',
  'l7.forms.responses.count.other',
  'l7.forms.responses.partial',
  'l7.noscript.site.search.partial',
  'l7.noscript.site.search.short',
  'l7.ov.missed',
  'l7.ov.notice.failing',
  'l7.ov.streak',
  'l7.review.announce.done',
  'l7.review.interleave.many',
  'l7.review.recap.missed',
  'l7.review.recap.more',
  'l7.review.session.early',
  'l7.review.setup.criterion.many',
  'l7.review.summary.blindGraded',
  'l7.siteReview.count',
  'l7.sites.lang.gaps.count',
  'l7.sites.table.limit',
  'l7.sites.waiting.page',
  'l7.study.leftOut.unreadable',
  'l7.study.noRecall',
  'l7.study.start',
  'l9.ann.recipientsAtPost',
  'l9.ask.err.askLimit',
  'l9.ask.err.paused',
  'l9.catalogue.count',
  'l9.collections.count',
  'l9.community.cards',
  'l9.community.reportCount',
  'l9.counter.mine',
  'l9.counter.minutesValue',
  'l9.counter.theirs',
  'l9.decks.cards',
  'l9.decks.counts',
  'l9.decks.skipped',
  'l9.exam.limit.some',
  'l9.harness.counts',
  'l9.invites.row.usesLeft',
  'l9.leaving.closedNotice',
  'l9.lifecycle.stopped',
  'l9.messages.thread',
  'l9.notes.err.tooLong',
  'l9.outline.health.counts',
  'l9.outline.health.totals',
  'l9.outline.import.diff.added',
  'l9.outline.import.diff.moved',
  'l9.outline.import.diff.recounted',
  'l9.outline.import.diff.removed',
  'l9.outline.import.diff.renamed',
  'l9.outline.import.parsed.counts',
  'l9.outline.lesson',
  'l9.outline.plan.summary',
  'l9.outline.print.counts',
  'l9.outline.progress.summary',
  'l9.outline.search.matches',
  'l9.outline.stats.line',
  'l9.outline.summary',
  'l9.pm.change',
  'l9.pm.saved',
  'l9.presence.count',
  'l9.presence.rest',
  'l9.preview.facts',
  'l9.preview.unit.count',
  'l9.raid.places',
  'l9.raid.resultMembers',
  'l9.ratings.summary',
  'l9.rec.window.readable',
  'l9.recert.batches',
  'l9.recert.intro',
  'l9.recert.skipped',
  'l9.shared.hours',
  'l9.shared.lessons',
  'l9.sheet.hours',
  'l9.sheet.lessons',
  'l9.statement.paused',
  'l9.tutor.err.too_many',
  'l9.tutor.find.others',
  'l9.waitlist.admitted',
  'l9.waitlist.count',
  'l9.waitlist.noLimit',
  'marketplace.preview.body',
  'marketplace.queue.age',
  'marketplace.queue.ageOne',
  'marketplace.queue.intro',
  'marketplace.queue.reports',
  'marketplace.queue.takedown.confirmBody',
  'marketplace.queue.takedown.noteHint',
  'marketplace.results.count',
  'metadata.timing.line',
  'metrics.bridge-row',
  'metrics.components',
  'metrics.pages',
  'metrics.pairs',
  'metrics.singletons',
  'metrics.topic-row',
  'nearby.health.row',
  'nearby.session.done',
  'note-graph.alt.hops',
  'note-graph.alt.reason.limit',
  'notes.transfer.preview.counts',
  'notes.transfer.undone',
  'online.hub.library.downloads',
  'pagesWs.snapCreated',
  'path.accepted',
  'path.bottleneck-none',
  'path.bottleneck-row',
  'path.mastered',
  'path.plan-count',
  'path.steps',
  'permission.center.readiness.progress',
  'planner.day.blocksCount',
  'planner.day.blocksCountOne',
  'planner.day.closeDeferred',
  'planner.day.closeFlagged',
  'planner.day.closeReplanDone',
  'planner.day.conflictBanner',
  'planner.day.conflictUnresolved',
  'planner.day.energyNeeds',
  'planner.day.energyUnplaced',
  'planner.day.windowDeferred',
  'privatevault.error.short',
  'privatevault.field.passphraseHint',
  'privatevault.settings.minutes',
  'privatevault.settings.seconds',
  'privatevault.unlock.notice',
  'quarantine.row.transitions',
  'quarantine.stuck',
  'report.pair',
  'roles.role.capCount',
  'rooms.option.minutes',
  'rooms.option.minutesDeep',
  'rooms.option.minutesIntensive',
  'rooms.option.minutesStandard',
  'rooms.participants.cards',
  's39.pw.fail.min-length',
  's4.el.analytics.heatmap.cell',
  's4.el.analytics.hour.rate',
  's4.el.analytics.hour.sparse',
  's4.el.analytics.leaks.cell',
  's4.el.analytics.leaks.row',
  's4.el.analytics.timeOfDay.cell',
  's4.el.backup.dialog.plain.post',
  's4.el.backup.feedback.mergeSummary.rescheduled',
  's4.el.backup.restore.done',
  's4.el.backup.restore.mergeDone.rescheduled',
  's4.el.platformServer.delivery.policy.value',
  's4.el.probe.route.table.value',
  's4l.audio-commute.gradeFailed',
  's4l.audio-commute.graded',
  's4l.audio-commute.scheduled',
  's4l.audio-commute.tmrQueued',
  's4l.tasks-detail.projectDeleteBody',
  's4l.tasks-detail.tagDeleteBody',
  's4n.commute.doneBody',
  's4n.dyn.cycle',
  's4n.dyn.s0',
  's4n.dyn.synced',
  's4n.tasks.count',
  's4n.tasks.openN',
  's4n.weekly.lapses',
  's4n.workload.avg',
  's4n.workload.bar.over',
  's4n.workload.bar.under',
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
  's5.reading-callers.epub.losses',
  's54.concept-inspector.dependents-count',
  's54.concept-inspector.prereqs',
  's54.concept-schema.anomaly-many',
  's54.concept-schema.props',
  's54.loadflow.capacity',
  's54.loadflow.chunks',
  's54.loadflow.headroom',
  's54.loadflow.overload',
  's57.interleavinghud.10',
  's57.interleavinghud.12',
  's57.techniqueaudithud.25',
  's57.toulminhud.30',
  'search.results.see-all',
  'sessions.capped',
  'sessions.endAll.confirm',
  'sessions.endAll.done',
  'sessions.warn.minutes',
  'settings.appearance.contrastMarks.summaryMixed',
  'settings.calendar.feeds.refreshed',
  'settings.calendar.pauses.problem.too-many',
  'settings.discovery.instanceName.description',
  'settings.discovery.instanceName.tooLong',
  'settings.discovery.instanceName.tooManyBytes',
  'settings.fsrs.msg.personalizedRescheduled',
  'settings.fsrs.msg.rescheduled',
  'settings.scheduler.format.min',
  'settings.scheduler.format.reviews',
  'share.inheritance.restore.confirm',
  'stepup.attempts',
  'stepup.state.allowed',
  'studios.dual.exportSuccess',
  'studios.notes.atLimit',
  'studios.notes.left',
  'studios.notes.tooLong',
  'studios.repr.cardsCount',
  'studios.spatial.historyCount',
  'sync.clear-warning',
  'synthesis.count',
  'synthesis.pair',
  'tags.count',
  'tags.view.total',
  'template.changelog.generated',
  'template.multi.count',
  'template.nav.deleteBreaks',
  'template.pack.summary',
  'template.readiness.blocked',
  'template.release.more',
  'template.save.too-large',
  'template.transfer.copied',
  'tokens.expiry.days',
  'tokens.field.expiryOption',
  'tokens.used.days',
  'tokens.used.hours',
  'tokens.used.minutes',
  'vault.erase.done',
  'vault.file.deleteUsed',
  'vault.files.orphansButton',
  'vault.files.orphansTitle',
  'vault.files.usedIn',
  'vault.history.row',
  'vault.import.commit',
  'vault.import.done',
  'vault.import.preview',
  'vault.import.unresolved',
  'vaultitems.csv.confirm',
  'vaultitems.csv.done',
  'vaultitems.csv.stopped',
  'vaultitems.history.limit',
  'workflow.freshness.days',
  'workflow.freshness.outdated',
  'workflow.review.overdue',
]

const arabic = (key: string): string => {
  for (const lane of Object.values(LANE_FILES))
    if (lane.ar[key] !== undefined) return lane.ar[key] as string
  // Messages that live in the base Arabic catalog rather than a lane file (focus.*, vault.*).
  const base = (fullArabic as Record<string, unknown>)[key]
  if (typeof base === 'string') return base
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

  it('agrees the noun in the twelve messages that had reached main unbaselined', () => {
    expect(say('online.hub.library.downloads', 2)).toBe('تنزيلان')
    expect(say('online.hub.library.downloads', 11)).toBe('11 تنزيلًا')
    expect(say('online.hub.library.downloads', 100)).toBe('100 تنزيل')
    expect(say('l7.forms.responses.count.other', 1)).toBe('رد مكتمل واحد')
    expect(say('l7.forms.responses.count.one', 1)).toBe('رد مكتمل واحد')
    expect(say('l7.forms.responses.count.other', 2)).toBe('ردان مكتملان')
    expect(say('l7.forms.responses.count.other', 11)).toBe('11 ردًّا مكتملًا')
    expect(say('l7.forms.responses.count.other', 100)).toBe('100 رد مكتمل')
    expect(say('l6.studyTimer.openFor.hours', 2)).toBe('ساعتان')
    expect(say('l6.studyTimer.openFor.days', 11)).toBe('11 يومًا')
    expect(say('l6.studyTimer.openFor.days', 100)).toBe('100 يوم')
    expect(say('search.results.see-all', 2, { scope: 'س' })).toBe('عرض النتيجتين في س')
    expect(say('search.results.see-all', 11, { scope: 'س' })).toBe('عرض كل 11 نتيجة في س')
    expect(say('diagnostics.integrity.confirm.one', 11, { check: 'ف' })).toBe(
      'يصلح هذا 11 صفًّا وجدها الفحص: ف. لا يمكن التراجع.',
    )
    expect(say('l7.review.setup.criterion.many', 2)).toBe('استدعاءان صحيحان متباعدان')
    expect(say('designerPanels.widgets', 3)).toBe('3 عناصر')
  })

  it('agrees the noun in the nine batch-5 lanes at 1, 2, 3, 11 and 100', () => {
    expect(say('designerPanels.lint.errors', 1)).toBe('خطأ واحد')
    expect(say('designerPanels.lint.errors', 2)).toBe('خطآن')
    expect(say('designerPanels.lint.errors', 3)).toBe('3 أخطاء')
    expect(say('designerPanels.lint.errors', 11)).toBe('11 خطأً')
    expect(say('designerPanels.lint.errors', 100)).toBe('100 خطأ')
    expect(say('planner.day.windowDeferred', 2, { date: 'غدًا' })).toBe('عنصران انتقلا إلى غدًا')
    expect(say('planner.day.windowDeferred', 11, { date: 'غدًا' })).toBe('11 عنصرًا انتقلت إلى غدًا')
    expect(say('planner.day.windowDeferred', 100, { date: 'غدًا' })).toBe('100 عنصر انتقلت إلى غدًا')
    expect(say('planner.day.blocksCount', 2, { minutes: 30 })).toBe('كتلتان، 30 دقيقة مخططة')
    expect(say('planner.day.blocksCountOne', 1, { minutes: 30 })).toBe('كتلة واحدة، 30 دقيقة مخططة')
    expect(say('l6b.selection.characters', 2)).toBe('حرفان')
    expect(say('l6b.selection.characters', 11)).toBe('11 حرفًا')
    expect(say('l6b.selection.characters', 100)).toBe('100 حرف')
    expect(say('focus.history.week', 2, { minutes: 50 })).toBe('هذا الأسبوع: 50 دقيقة في جلستين')
    expect(say('focus.countdown.aria', 2)).toBe('يبدأ بعد ثانيتين')
    expect(say('focus.countdown.aria', 5)).toBe('يبدأ بعد 5 ثوانٍ')
    expect(say('template.pack.summary', 2, { name: 'أ', size: '1MB' })).toBe('أ، قالبان، 1MB')
    expect(say('template.pack.summary', 11, { name: 'أ', size: '1MB' })).toBe('أ، 11 قالبًا، 1MB')
    expect(say('vault.files.orphansButton', 2)).toBe('حذف ملفين غير مستخدمين')
    expect(say('vault.files.orphansButton', 11)).toBe('حذف 11 ملفًا غير مستخدم')
    expect(say('l11b.print.partial', 100, { shown: 12 })).toBe(
      'أول 12 من 100 بطاقة؛ بقية المجموعة ليست على هذه الورقة',
    )
    expect(say('l11b.replace.ran', 2)).toBe('تم الاستبدال في بطاقتين')
    expect(say('studios.repr.cardsCount', 2)).toBe('بطاقتان')
    expect(say('l6b.nav.slot.marks', 3, { n: 4, kind: 'x' })).toBe('الموضع 4: 3 علامات، أغلبها x')
  })

  it('agrees the noun in the l6 lanes', () => {
    expect(say('l6.pace.inDays', 2)).toBe('الامتحان بعد يومين')
    expect(say('l6.pace.inDays', 11)).toBe('الامتحان بعد 11 يومًا')
    expect(say('l6.studyTimer.total', 1)).toBe('درست دقيقة واحدة اليوم.')
    expect(say('l6.outline.notes', 100)).toBe('100 ملاحظة')
  })

  it('agrees the noun on the l6 capture quantities at the values the app passes', () => {
    expect(say('l6.catchUp.older', 2, { days: 2 })).toBe(
      'الأيام الأقدم من يومين مستبعدة. فهي تاريخ وليست عملًا.',
    )
    expect(say('l6.catchUp.older', 11, { days: 11 })).toBe(
      'الأيام الأقدم من 11 يومًا مستبعدة. فهي تاريخ وليست عملًا.',
    )
    expect(say('l6.idle.autoEnded', 2, { minutes: 2 })).toBe(
      'انتهت هذه الجلسة تلقائيًا بعد دقيقتين دون إجابة.',
    )
    expect(say('l6.idle.autoEnded', 30, { minutes: 30 })).toBe(
      'انتهت هذه الجلسة تلقائيًا بعد 30 دقيقة دون إجابة.',
    )
    expect(say('l6.importUndo.errClosed', 7, { days: 7 })).toBe(
      'انتهت مهلة التراجع عن هذا الاستيراد (7 أيام).',
    )
    expect(say('l6.deckOptions.maxIntervalHint', 4, { days: 4 })).toBe(
      'يحدد أقصى مدة لتأجيل البطاقة. 4 أيام على الأقل، أو اتركه فارغًا.',
    )
    expect(say('l6.deckOptions.errInterval', 4, { days: 4 })).toBe(
      'أدخل 4 أيام على الأقل، أو اتركه فارغًا.',
    )
    expect(say('l6.rules.preview', 20, { count: 20 })).toBe('معاينة على آخر 20 لقطة')
    expect(say('l6.rules.previewNone', 2, { count: 2 })).toBe('لا قاعدة تلمس آخر لقطتين.')
    expect(say('l6.rules.errTooLong', 200, { max: 200 })).toBe('اجعل القيم أقل من 200 حرف.')
    expect(say('l6.rules.errLimit', 100, { limit: 100 })).toBe('بلغت حد 100 قاعدة.')
    expect(say('l6.rcopy.hlSkippedCap', 50, { count: 2, cap: 50 })).toBe(
      'المستبعد: 2. الحد الأقصى 50 مسودة لكل إجراء.',
    )
    expect(say('l6.savedSearch.namePlaceholder', 60, { max: 60 })).toBe('الاسم، حتى 60 حرفًا')
    expect(say('l6.savedSearch.errQueryLong', 200, { max: 200 })).toBe(
      'هذا البحث أطول من أن يُحفظ (200 حرف كحد أقصى).',
    )
    expect(say('l6.rpage.youtubeHint', 1, { minutes: 1 })).toBe(
      'يستورد مسارات الترجمة مجمّعة في مقاطع مدتها دقيقة واحدة بطوابع زمنية جاهزة لـ SQ3R.',
    )
    expect(say('l6.rpage.threshold', 2, { encounters: 2, days: 2 })).toBe(
      'الحد: ≥لقاءين على ≥يومين',
    )
    expect(say('l6.rpage.ambientNote', 5, { encounters: 5, days: 3 })).toContain(
      'عبر 5 جلسات متباعدة أو أكثر على ≥3 أيام مختلفة',
    )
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
    // Arabic dual is the noun alone: a number in front ("2 سؤالان") says the count twice.
    expect(say('exam.profiles.questions', 2)).toBe('سؤالان')
    expect(say('exam.profiles.questions', 1)).toBe('سؤال واحد')
    expect(say('exam.profiles.questions', 5)).toBe('5 أسئلة')
    expect(say('exam.profiles.questions', 11)).toBe('11 سؤالًا')
    // A range keeps its numbers: the plural follows the high end.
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
  it('agrees the noun in the vault and security lane', () => {
    expect(say('privatevault.settings.minutes', 2)).toBe('دقيقتان')
    expect(say('privatevault.settings.minutes', 11)).toBe('11 دقيقة')
    expect(say('privatevault.settings.minutes', 100)).toBe('100 دقيقة')
    expect(say('privatevault.settings.seconds', 3)).toBe('3 ثوانٍ')
    expect(say('privatevault.error.short', 2)).toBe('استخدم حرفين على الأقل.')
    expect(say('privatevault.error.short', 11)).toBe('استخدم 11 حرفًا على الأقل.')
    expect(say('audit.count', 2)).toBe('حدثان')
    expect(say('audit.count', 11)).toBe('11 حدثًا')
    expect(say('audit.count', 100)).toBe('100 حدث')
    expect(say('roles.role.capCount', 3)).toBe('3 قدرات')
    expect(say('sessions.endAll.done', 2)).toBe('أُنهيت جلستان.')
    expect(say('sessions.capped', 11)).toBe('تُعرض أحدث 11 جلسة، ولا تُعرض الأقدم.')
    expect(say('quarantine.stuck', 11)).toBe(
      '11 ملفًا ينتظر أطول مما يسمح به الطابور. لم يُشغَّل فحصه.',
    )
    expect(say('stepup.attempts', 2)).toBe('بقيت محاولتان قبل أن يُقفل هذا الإجراء.')
    expect(say('health.count.reused', 3)).toBe('3 مكرّرة')
    expect(say('health.count.old', 11)).toBe('11 قديمًا')
    expect(say('tokens.field.expiryOption', 2)).toBe('يومان')
    expect(say('tokens.expiry.days', 0)).toBe('انتهت المدة')
    expect(say('tokens.used.minutes', 0)).toBe('استُخدم الآن')
  })

  it('agrees the noun in the pages, graph and collections lane', () => {
    expect(say('comments.bulk.confirm', 2)).toBe('هل تريد حل سلسلتين؟')
    expect(say('comments.bulk.confirm', 11)).toBe('هل تريد حل 11 سلسلة؟')
    expect(say('share.inheritance.restore.confirm', 3)).toBe(
      'هل تريد استعادة الوراثة وتغيير 3 صفوف؟',
    )
    expect(say('guest.badge', 3)).toBe('ضيف، 3 صفحات')
    expect(say('canvas.minimap.summary', 2)).toBe('عنصران عند 7٪')
    expect(say('tags.count', 2)).toBe('استخدامان')
    expect(say('tags.count', 100)).toBe('100 استخدام')
    expect(say('workflow.review.overdue', 2)).toBe('كان الاستحقاق 7، متأخرة بيومين.')
    expect(say('workflow.freshness.days', 11)).toBe('11 يومًا')
    expect(say('workflow.freshness.outdated', 3)).toBe('تجاوزت موعد مراجعتها بـ 3 أيام.')
    expect(say('collections.count', 2)).toBe('ملاحظتان')
    expect(say('collections.hidden', 11)).toBe('11 ملاحظة لا يمكنك قراءتها')
    expect(say('collections.removed', 0)).toBe('لا ملاحظات محذوفة')
    expect(say('duplicate.done', 2)).toBe('تم تكرار صفحتين.')
  })

  it('agrees the noun in the collaboration, metrics and path lane', () => {
    expect(say('path.steps', 2)).toBe('خطوتان')
    expect(say('path.steps', 11)).toBe('11 خطوة')
    expect(say('metrics.pairs', 3)).toBe('3 أزواج')
    expect(say('metrics.pairs', 11)).toBe('11 زوجًا')
    expect(say('metrics.components', 2)).toBe('مجموعتان منفصلتان')
    expect(say('metrics.singletons', 2)).toBe('صفحتان وحدهما')
    expect(say('report.pair', 2)).toBe('7 و7 يشتركان في جارين')
    expect(say('a11y.panel.total', 2)).toBe('ملاحظتان')
    expect(say('backup.workspace.restored', 0)).toBe('لم تُستعد أي صفحة.')
    expect(say('index.build.progress', 2)).toBe('7 من صفحتين')
    expect(say('sync.clear-warning', 11)).toBe('مسح بيانات الموقع الآن يفقد 11 تعديلًا لم يُرسل.')
    expect(say('synthesis.count', 2)).toBe('زوجان يشتركان في جيران دون رابط')
  })

  it('agrees the noun in the s4l audio-commute studio', () => {
    expect(say('s4l.audio-commute.graded', 1)).toBe('قُيّمت بطاقة واحدة دون استخدام يديك.')
    expect(say('s4l.audio-commute.graded', 2)).toBe('قُيّمت بطاقتان دون استخدام يديك.')
    expect(say('s4l.audio-commute.graded', 11)).toBe('قُيّمت 11 بطاقةً دون استخدام يديك.')
    expect(say('s4l.audio-commute.graded', 100)).toBe('قُيّمت 100 بطاقة دون استخدام يديك.')
    expect(say('s4l.audio-commute.scheduled', 2)).toBe('جُدولت بطاقتان وفق FSRS')
    expect(say('s4l.audio-commute.scheduled', 11)).toBe('جُدولت 11 بطاقةً وفق FSRS')
    expect(say('s4l.audio-commute.scheduled', 100)).toBe('جُدولت 100 بطاقة وفق FSRS')
    expect(say('s4l.audio-commute.gradeFailed', 2)).toBe(
      'تعذّرت جدولة بطاقتين (ربما حُذفت البطاقتان؟)',
    )
    expect(say('s4l.audio-commute.gradeFailed', 11)).toBe(
      'تعذّرت جدولة 11 بطاقةً (ربما حُذفت البطاقة؟)',
    )
    expect(say('s4l.audio-commute.gradeFailed', 100)).toBe(
      'تعذّرت جدولة 100 بطاقة (ربما حُذفت البطاقة؟)',
    )
    expect(say('s4l.audio-commute.tmrQueued', 1)).toBe('أُضيفت بطاقة واحدة إلى إعادة النوم الليلة')
    expect(say('s4l.audio-commute.tmrQueued', 100)).toBe('أُضيفت 100 بطاقة إلى إعادة النوم الليلة')
  })
  describe('batch 4: the review flow and deck study lane', () => {
    it('agrees the card noun through the review session', () => {
      expect(say('l7.decks.count.all', 1)).toBe('كارت واحد')
      expect(say('l7.decks.count.all', 2)).toBe('كارتين')
      expect(say('l7.decks.count.all', 3)).toBe('3 كروت')
      expect(say('l7.decks.count.all', 11)).toBe('11 كارت')
      expect(say('l7.decks.count.all', 100)).toBe('100 كارت')
      expect(say('l7.review.announce.done', 0)).toBe('انتهت الجلسة. لم تُراجَع أي بطاقة.')
      expect(say('l7.review.announce.done', 1)).toBe('انتهت الجلسة. تمت مراجعة بطاقة واحدة.')
      expect(say('l7.review.announce.done', 2)).toBe('انتهت الجلسة. تمت مراجعة بطاقتين.')
      expect(say('l7.review.announce.done', 3)).toBe('انتهت الجلسة. تمت مراجعة 3 بطاقات.')
      expect(say('l7.review.announce.done', 11)).toBe('انتهت الجلسة. تمت مراجعة 11 بطاقة.')
      expect(say('l7.study.start', 1)).toBe('ابدأ كارت واحد')
      expect(say('l7.study.start', 2)).toBe('ابدأ كارتين')
      expect(say('l7.study.start', 11)).toBe('ابدأ 11 كارت')
      expect(say('l7.study.start', 0)).toBe('مفيش كروت تبدأ')
    })

    it('carries the dual and the number-neutral tail in the recap lines', () => {
      expect(say('l7.review.recap.more', 2)).toBe('+كارتين كمان في الجلسة دي')
      expect(say('l7.review.recap.more', 0)).toBe('مفيش كروت زيادة في الجلسة دي')
      expect(say('l7.review.recap.missed', 1)).toBe(
        'كارت واحد فاتك — معروض الأول، مع التقييم اللي حطيته. وبعده اللي اتذكر كويس.',
      )
      expect(say('l7.review.recap.missed', 2)).toBe(
        'كارتين فاتوك — معروضين الأول، مع التقييم اللي حطيته. وبعدهم اللي اتذكروا كويس.',
      )
      expect(say('l7.review.session.early', 2)).toBe(
        'اتنين منهم لسه مش مستحقين. التمرين بدري مسموح وبيغيّر جدولهم زي أي مراجعة.',
      )
    })

    it('agrees the noun inside a parenthetical or a fragment', () => {
      expect(say('l7.decks.count.box', 2)).toBe('7 من كارتين (صندوق 7)')
      expect(say('l7.decks.count.box', 11)).toBe('7 من 11 كارت (صندوق 7)')
      expect(say('l7.decks.variants.count', 2)).toBe('صياغتين بديلتين — بتتبدّل كل مراجعة')
      expect(say('l7.decks.cloze.detected', 0)).toBe('ما اتلقاش إجابات')
      expect(say('l7.decks.bulk.detected', 1)).toBe('اتلقى كارت واحد')
      expect(say('l7.decks.fsrs.needMore', 2)).toBe(
        'محتاج 7 مراجعة على الأقل علشان تحسّن (اتنين لحد دلوقتي).',
      )
      expect(say('l7.study.leftOut.unreadable', 2)).toBe('، وكارتين بتاريخ استحقاق مش مقروء')
      expect(say('l7.study.noRecall', 1)).toBe(
        'كارت واحد اتخطى بفلتر التذكر لأن الموديل معندوش تقدير (كروت جديدة، أو مفيش مراجعة محفوظة).',
      )
      expect(say('l7.review.interleave.many', 2)).toBe(
        'بتخلط مجموعتين بالتبادل بين المواد (Rohrer 2020: d=0.83 مقابل التمرين المركّز).',
      )
      expect(say('l7.review.summary.blindGraded', 1)).toBe(
        'كارت واحد اتقيّم من غير ما يشوف — التصحيحات هتظهر في الجلسة الجاية.',
      )
    })
  })
  describe('batch 5: the settings, rooms and dashboard lane', () => {
    it('agrees the counted unit in a short label', () => {
      expect(say('rooms.option.minutes', 1)).toBe('دقيقة واحدة')
      expect(say('rooms.option.minutes', 2)).toBe('دقيقتان')
      expect(say('rooms.option.minutes', 3)).toBe('3 دقائق')
      expect(say('rooms.option.minutes', 15)).toBe('15 دقيقة')
      expect(say('rooms.option.minutesStandard', 25)).toBe('25 دقيقة (بومودورو قياسي)')
      expect(say('rooms.option.minutesIntensive', 2)).toBe('دقيقتان (مكثّفة)')
      expect(say('settings.scheduler.format.reviews', 2)).toBe('مراجعتان')
      expect(say('settings.scheduler.format.reviews', 3)).toBe('3 مراجعات')
      expect(say('settings.scheduler.format.min', 1)).toBe('دقيقة واحدة')
      expect(say('rooms.participants.cards', 2)).toBe('بطاقتان')
      expect(say('rooms.participants.cards', 0)).toBe('لا بطاقات')
    })

    it('agrees the noun in a part of a total, a parenthetical and a dashboard line', () => {
      expect(say('permission.center.readiness.progress', 2)).toBe('مُنحت 7 من إذنين')
      expect(say('permission.center.readiness.progress', 11)).toBe('مُنحت 7 من 11 إذنًا')
      expect(say('detox.progress', 11)).toBe('اكتملت 7 من 11 خطوة')
      expect(say('settings.appearance.contrastMarks.summaryMixed', 1)).toBe(
        'بعض المظاهر لا تلبي 7 في فحص واحد. التفاصيل أدناه.',
      )
      expect(say('settings.fsrs.msg.rescheduled', 2)).toBe(' (أُعيدت جدولة بطاقتين)')
      expect(say('settings.fsrs.msg.personalizedRescheduled', 1)).toBe(' وأُعيدت جدولة بطاقة واحدة')
      expect(say('dash.loop.pastTarget', 2)).toBe('مراجعتان اليوم، تجاوزت الهدف وهو 7')
      expect(say('dash.loop.pastTarget', 3)).toBe('3 مراجعات اليوم، تجاوزت الهدف وهو 7')
    })
  })
  describe('batch 6: the base catalog', () => {
    it('agrees the noun in the base catalog messages', () => {
      expect(say('breathing.minutesValue', 1)).toBe('دقيقة واحدة')
      expect(say('breathing.minutesValue', 2)).toBe('دقيقتان')
      expect(say('breathing.minutesValue', 15)).toBe('15 دقيقة')
      expect(say('database.xlsx.warn.error_cell', 2)).toBe('تُركت خليتان فيهما أخطاء Excel فارغة.')
      expect(say('database.xlsx.warn.error_cell', 0)).toBe('لم تُترك أي خلية فيها أخطاء Excel.')
      expect(say('database.xlsx.warn.merged', 1)).toBe(
        'أُلغي دمج نطاق واحد: تبقى القيمة في الخلية العلوية اليسرى.',
      )
      expect(say('database.xlsx.warn.merged', 0)).toBe('لم يُلغَ دمج أي نطاق.')
      expect(say('database.importNew.warnings', 0)).toBe(
        'لا ملاحظات: بعض الإعدادات أشارت إلى عناصر غير موجودة وأُسقطت.',
      )
      expect(say('database.xlsx.warn.fake_leap_day', 2)).toBe(
        'خليتان تحملان 29 فبراير 1900، وهو تاريخ اخترعه Excel. استُوردتا كرقمين.',
      )
      expect(say('habits.insights.repair', 2)).toBe('إصلاح يومين فائتين')
      expect(say('habits.insights.repair', 11)).toBe('إصلاح 11 يومًا فائتًا')
      expect(say('habits.practice.removed', 1)).toBe(
        'أُزيلت مراسي الصلاة من عادة واحدة. العادات وسجلها باقية.',
      )
    })
  })

  describe('batch 8: the context variability page', () => {
    // contextVariability.bound.line is asserted here rather than added to SWEPT: its text carries a
    // literal card label ("البطاقة #{id}"), and the generic check rejects any "#" in the output.
    it('agrees the noun in a count of reviews, days and cards', () => {
      expect(
        say('contextVariability.audit.summary', 2, { reviews: 2, days: 3, inside: 40, spread: 12 }),
      ).toBe('مراجعتان خلال 3 أيام، منها 40% داخل جلسة مسجّلة، وانتشار السياق 12%.')
      expect(
        say('contextVariability.audit.summary', 100, {
          reviews: 100,
          days: 100,
          inside: 40,
          spread: 12,
        }),
      ).toBe('100 مراجعة خلال 100 يوم، منها 40% داخل جلسة مسجّلة، وانتشار السياق 12%.')
      expect(
        say('contextVariability.transfer.result', 2, {
          cards: 2,
          home: 'س',
          away: 'ص',
          gap: 3,
          low: 1,
          high: 5,
        }),
      ).toBe('في المنزل س، وخارجه ص. الفرق 3 (المدى 95% من 1 إلى 5)، على بطاقتين.')
      expect(say('contextVariability.rate.reviews', 2)).toBe('مراجعتان')
      expect(say('contextVariability.rate.reviews', 11)).toBe('11 مراجعةً')
      expect(say('contextVariability.goals.more', 2)).toBe('نحو مراجعتين إضافيتين ستجعله مألوفًا.')
      expect(say('contextVariability.goals.more', 100)).toBe('نحو 100 مراجعة إضافية ستجعله مألوفًا.')
      expect(
        say('contextVariability.bound.line', 2, {
          id: 'a1',
          share: 50,
          reviews: 2,
          home: 'س',
          why: 'سبب',
        }),
      ).toBe('البطاقة #a1: 50% من مراجعتين في س. سبب')
    })
  })
  describe('batch 7: the rest of the settings, rooms and dashboard lane', () => {
    it('agrees the noun in a limit, a repair count and a snapshot count', () => {
      expect(say('designer.checklist.full', 1, { max: 1 })).toBe(
        'تحتوي قائمة التحقق على عنصر واحد كحد أقصى.',
      )
      expect(say('designer.checklist.full', 2, { max: 2 })).toBe(
        'تحتوي قائمة التحقق على عنصرين كحد أقصى.',
      )
      expect(say('designer.checklist.full', 11, { max: 11 })).toBe(
        'تحتوي قائمة التحقق على 11 عنصرًا كحد أقصى.',
      )
      expect(say('designer.checklist.full', 100, { max: 100 })).toBe(
        'تحتوي قائمة التحقق على 100 عنصر كحد أقصى.',
      )
      expect(say('designer.code.limit', 3, { max: 3 })).toBe('توقف عند 3 أحرف.')
      expect(say('designer.code.limit', 11, { max: 11 })).toBe('توقف عند 11 حرفًا.')
      expect(say('designer.footer.limit', 2, { max: 2 })).toBe('توقف عند حرفين.')
      expect(say('designer.links.full', 2, { max: 2 })).toBe(
        'يحتوي المكوّن على رابطين كحد أقصى. يبقى هذا الرابط كلمات.',
      )
      expect(say('designer.links.full', 3, { max: 3 })).toBe(
        'يحتوي المكوّن على 3 روابط كحد أقصى. يبقى هذا الرابط كلمات.',
      )
      expect(say('designer.long.full', 2, { max: 2 })).toBe('تحتوي الصفحة على بطاقتين كحد أقصى.')
      expect(say('designer.long.help', 2, { max: 2 })).toBe(
        'تُمرَّر الصفحة ككتلة واحدة وتتسع إلى بطاقتين كحد أقصى.',
      )
      expect(say('designer.long.help', 100, { max: 100 })).toBe(
        'تُمرَّر الصفحة ككتلة واحدة وتتسع إلى 100 بطاقة كحد أقصى.',
      )
      expect(say('diagnostics.integrity.confirm.all', 11, { checks: 11 })).toBe(
        'يشغّل هذا 11 عملية إصلاح دفعة واحدة ويغيّر صفوفا مخزنة. لا يمكن التراجع.',
      )
      expect(say('pagesWs.snapCreated', 2)).toBe(
        'تم إنشاء لقطتين للملاحظات. تبقى الملاحظات هي المرجع.',
      )
      expect(say('pagesWs.snapCreated', 100)).toBe(
        'تم إنشاء 100 لقطة للملاحظات. تبقى الملاحظات هي المرجع.',
      )
    })

    it('agrees both numbers when one sentence carries two counts', () => {
      expect(say('dash.loop.ofTarget', 2)).toBe('مراجعتان من أصل 7 مراجعات اليوم')
      expect(say('dash.loop.ofTarget', 11)).toBe('11 مراجعةً من أصل 7 مراجعات اليوم')
      expect(say('dash.loop.ofTarget', 100)).toBe('100 مراجعة من أصل 7 مراجعات اليوم')
      expect(say('dash.loop.ofTarget', 3, { target: 100 })).toBe(
        '3 مراجعات من أصل 100 مراجعة اليوم',
      )
      expect(say('settings.calendar.feeds.refreshed', 2, { events: 2, todos: 3 })).toBe(
        'تمت قراءة حدثين و3 مهام.',
      )
      expect(say('settings.calendar.feeds.refreshed', 11, { events: 11, todos: 2 })).toBe(
        'تمت قراءة 11 حدثًا ومهمتين.',
      )
      expect(say('settings.calendar.pauses.problem.too-many', 2, { max: 2 })).toBe(
        'وصلت إلى حد فترتي إيقاف.',
      )
      expect(say('settings.calendar.pauses.problem.too-many', 3, { max: 3 })).toBe(
        'وصلت إلى حد 3 فترات إيقاف.',
      )
    })
  })
  describe('batch 9: the keys that reached main unbaselined', () => {
    it('agrees the noun in a count of quotes, learners, days and cards', () => {
      expect(say('l18.inbox.note.inserted', 2)).toBe('أُدرج اقتباسان.')
      expect(say('l18.inbox.note.inserted', 11)).toBe('أُدرج 11 اقتباسًا.')
      expect(say('l9.ann.recipientsAtPost', 2)).toBe(
        'وصل إلى متعلمين عند النشر. العدد مأخوذ قبل أي سحب.',
      )
      expect(say('iiStudio.projection.streak', 2, { days: 2 })).toBe('السلسلة الحالية: يومان')
      expect(say('iiStudio.projection.referenceMedian', 100, { days: 100 })).toBe(
        'الوسيط المرجعي: 100 يوم (لالي 2009)',
      )
      expect(say('s4n.workload.bar.over', 2, { day: 'D1', weekday: 'D2' })).toBe(
        'D1 (D2): بطاقتان، فوق الهدف اليومي',
      )
      expect(say('s4n.workload.bar.under', 11, { day: 'D1', weekday: 'D2' })).toBe(
        'D1 (D2): 11 بطاقةً، دون الهدف اليومي',
      )
      expect(say('vaultitems.history.limit', 2)).toBe('الاحتفاظ بآخر نسختين')
    })

    it('agrees a fraction of a total and a three-part change log', () => {
      expect(say('l18.inbox.counts', 11, { unread: 4, total: 11 })).toBe(
        '4 في الانتظار من 11 محفوظةً',
      )
      expect(say('l18.inbox.counts', 2, { unread: 4, total: 2 })).toBe('4 في الانتظار من محفوظتين')
      expect(say('template.changelog.generated', 3, { pages: 2, widgets: 3, strings: 11 })).toBe(
        '3 تغييرات: صفحتان، 3 عناصر، 11 نصًا',
      )
      expect(say('s4l.tasks-detail.tagDeleteBody', 2)).toBe(
        'سيُزال الوسم من مهامه البالغ عددها مهمتان. لن تُحذف المهام نفسها. لا يمكن التراجع عن ذلك.',
      )
    })
  })
  it('agrees the count in the capture tag confirms, which carry a literal # in the tag', () => {
    expect(say('caporg.tagConfirmRemove', 2, { tag: 'x' })).toBe(
      'إزالة #x من لقطتين؟ لن تُحذف أي لقطة.',
    )
    expect(say('caporg.tagConfirmRemove', 11, { tag: 'x' })).toBe(
      'إزالة #x من 11 لقطة؟ لن تُحذف أي لقطة.',
    )
    expect(say('caporg.tagConfirmRename', 2, { from: 'a', to: 'b' })).toBe(
      'إعادة تسمية #a إلى #b في لقطتين؟',
    )
    expect(say('caporg.tagConfirmRename', 100, { from: 'a', to: 'b' })).toBe(
      'إعادة تسمية #a إلى #b في 100 لقطة؟',
    )
  })

  it('l11b counted nouns agree at 1, 2, 11 and 100', () => {
    expect(say('l11b.note.tooLong', 1, { max: 1 })).toBe(
      'الملاحظة تحمل حتى حرف واحد. ضع الباقي في البطاقة.',
    )
    expect(say('l11b.note.tooLong', 2, { max: 2 })).toBe(
      'الملاحظة تحمل حتى حرفين. ضع الباقي في البطاقة.',
    )
    expect(say('l11b.note.tooLong', 11, { max: 11 })).toBe(
      'الملاحظة تحمل حتى 11 حرفًا. ضع الباقي في البطاقة.',
    )
    expect(say('l11b.note.tooLong', 100, { max: 100 })).toBe(
      'الملاحظة تحمل حتى 100 حرف. ضع الباقي في البطاقة.',
    )
    expect(say('l11b.versions.cap', 2, { cap: 2 })).toBe('يُحفظ آخر إصدارين. الأقدم يسقط.')
    expect(say('l11b.versions.cap', 100, { cap: 100 })).toBe('يُحفظ آخر 100 إصدار. الأقدم يسقط.')
    expect(say('l11b.selection.part.states', 11, { states: 11 })).toBe('11 بطاقة')
    expect(say('l11b.goal.suggestion', 3, { days: 3, goal: 20 })).toBe(
      'وسيطك في آخر 3 أيام هو 20 في اليوم. والرقم رقمك تختاره.',
    )
  })

})
