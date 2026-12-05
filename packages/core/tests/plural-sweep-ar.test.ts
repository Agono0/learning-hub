import { describe, expect, it } from 'vitest'
import { ar as fullArabic } from '../src/i18n/catalogs/ar'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'
import { formatMessage, hasPlural, validateMessage } from '../src/i18n/plural'

/**
 * Arabic count messages that were frozen in one grammatical form and now select on the count
 * (plural sweep, batch 1: the capture lanes; batch 2: l9 courses, social and tutor lanes; batch 3: l7 forms and site-nav; batch 4: l6 learning capture and reading lists; batch 5: the nine lanes planner, l11b, l6b, designer, designerPanels, focus, studios, template, vault). Each batch adds its keys here.
 */
const SWEPT = [
  'l6.chunks.overdue',
  'l6.epub.preflight.chapters',
  'l6.catchUp.older',
  'l6.deckOptions.errInterval',
  'l6.deckOptions.maxIntervalHint',
  'l6.epub.preflight.scripts',
  'l6.footnotes.missing',
  'l6.idle.autoEnded',
  'l6.importPreview.willSkipModels',
  'l6.importRejections.more',
  'l6.importUndo.confirm',
  'l6.importUndo.errClosed',
  'l6.ink.selected',
  'l6.lists.overdue',
  'l6.outline.notes',
  'l6.outline.searchCount',
  'l6.pace.estimated',
  'l6.pace.inDays',
  'l6.pace.past',
  'l6.rcopy.hlSkippedCap',
  'l6.rcopy.srcFieldCount',
  'l6.reader.chapterCount',
  'l6.reader.selected',
  'l6.rpage.ambientNote',
  'l6.rpage.glossTruncated',
  'l6.rpage.threshold',
  'l6.rpage.youtubeHint',
  'l6.rules.errLimit',
  'l6.rules.errTooLong',
  'l6.rules.preview',
  'l6.rules.previewNone',
  'l6.rules.previewHit',
  'l6.rules.undoDone',
  'l6.savedSearch.errQueryLong',
  'l6.savedSearch.namePlaceholder',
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
  's4l.audio-commute.graded',
  's4l.audio-commute.scheduled',
  's4l.audio-commute.gradeFailed',
  's4l.audio-commute.tmrQueued',
  'online.hub.library.downloads',
  'search.results.see-all',
  'diagnostics.integrity.confirm.one',
  'l6.studyTimer.openFor.minutes',
  'l6.studyTimer.openFor.hours',
  'l6.studyTimer.openFor.days',
  'l7.forms.responses.count.other',
  'l7.forms.responses.count.one',
  'l7.forms.responses.partial',
  'l7.review.setup.criterion.many',
  'designerPanels.widgets',
  'designer.find.results',
  'designer.history.config',
  'designer.history.undid',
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
  'focus.block.limit',
  'focus.countdown.aria',
  'focus.history.confirmRange',
  'focus.history.minutes',
  'focus.history.week',
  'focus.wrapup.away',
  'focus.wrapup.breaksLine',
  'focus.wrapup.minutesValue',
  'l11b.print.partial',
  'l11b.replace.announce.ran',
  'l11b.replace.ran',
  'l11b.replace.run',
  'l11b.selection.part.decks',
  'l11b.selection.part.minLapses',
  'l6b.nav.slot.marks',
  'l6b.notes.notice.exported',
  'l6b.progress.notice.exported',
  'l6b.retention.skipped',
  'l6b.selection.characters',
  'l6b.selection.pieces',
  'planner.day.blocksCountOne',
  'planner.day.closeDeferred',
  'planner.day.closeFlagged',
  'planner.day.closeReplanDone',
  'planner.day.conflictBanner',
  'planner.day.conflictUnresolved',
  'planner.day.energyNeeds',
  'planner.day.energyUnplaced',
  'planner.day.windowDeferred',
  'billing.count.due',
  'billing.count.invoices',
  'billing.count.overdue',
  'billing.count.paid',
  'billing.usage.automation.dropped',
  'billing.usage.automation.enabled.uncapped',
  'dash.loop.pastTarget',
  'dash.quick.graded',
  'database.bulk.counts',
  'database.bulk.review',
  'database.importNew.warnings',
  'database.views.relationDangling',
  'database.xlsx.warn.error_cell',
  'database.xlsx.warn.fake_leap_day',
  'database.xlsx.warn.merged',
  's5rv5y.hl.selected',
  's5rv5y.tools.endnotes',
  's5rv5y.tools.libraryCounts',
  'settings.appearance.contrastMarks.summaryMixed',
  'settings.fsrs.msg.personalizedRescheduled',
  'settings.fsrs.msg.rescheduled',
  'settings.scheduler.format.reviews',
  'metrics.bridge-row',
  'metrics.components',
  'metrics.pages',
  'metrics.pairs',
  'metrics.singletons',
  'metrics.topic-row',
  'privatevault.list.damaged',
  'privatevault.unlock.notice',
  'rooms.participants.cards',
  'c6.server.manifest',
  'design.contrast.failBody',
  'design.export.clean',
  'collections.count',
  'collections.hidden',
  'collections.removed',
  'links.type.related-count',
  'pagesWs.crumbs.overflow',
  'path.mastered',
  'path.plan-count',
  'path.skipped',
  'path.steps',
  'related.duplicates',
  'design.fixed',
  'chunks.progress.files',
  'chunks.progress.line',
  'l6u.export.preview',
  'l6u.lists.missingCount',
  'l6u.lists.pages',
  'l6u.next.skippedCount',
  'notes.paths.deeper',
  'notes.transfer.preview.issues',
  'notes.transfer.preview.unrepresentable',
  's5.reading-callers.epub.losses',
  'ambient.prefs.creditsErrors',
  'ambient.presets.limit',
  'ambient.tasks.hidden',
  'auditTrail.denials.banner',
  'auditTrail.integrity.ok',
  'auditTrail.integrity.okCapped',
  'destructive.bulk.overLimit',
  'permission.center.readiness.partial',
  'permission.center.readiness.pending',
  'permission.center.readiness.progress',
  'a11y.panel.total',
  'a11y.summary.many',
  'comments.bulk.confirm',
  'comments.inbox.comments',
  'comments.inbox.unread',
  'insights.health.more',
  'nearby.devices.lastResult',
  'nearby.history.done',
  'nearby.pair.mismatch',
  'nearby.sync.resumed',
  's39.pw.fail.min-length',
  'l6y.shelf.deleteWarning',
  'l6y.shelf.duplicates',
  'l6y.shelf.results',
  'mtc.real.empty.body',
  'mtc.real.sample',
  'mtc.realData.sample',
  'note-graph.alt.hops',
  'note-graph.alt.reason.limit',
  'notifications.label.count',
  'notifications.streak.title',
  'platform.device.find.count',
  'platform.device.section.rows',
  'platform.intake.resume.body',
  's4l.weekly.dueTip',
  's4l.weekly.mature',
  's4l.weekly.passed',
  't5.edges.fact.rows',
  't5.edges.find.count',
  't5.edges.find.idle',
  'l6m.compare.count',
  'l6m.copy.copied',
  'l6x.ahead.tooMany',
  'l6x.excerpts.counts',
  'l7a.prompts.review',
  'l7a.prompts.tidy',
  'l7d.resurface.clozeCount',
  'l7d.resurface.suggestCount',
  'placementCheck.meta',
  'placementCheck.result.count',
  'resurface.suggest.label',
  'resurface.suggest.ticked',
  's5ink.ink.heavy',
  'about.assets.count',
  'about.assets.folder',
  'about.notices.intro',
  'c8.rp.done',
  'c8.rp.keep',
  'c8.st.bound',
  'graph.local.filter.matchCount',
  'graph.local.filtered-count',
  'report.pair',
  'share.inheritance.restore.confirm',
  'sync.clear-warning',
  'sync.pending',
  'synthesis.count',
  'synthesis.pair',
  'tags.count',
  'tags.view.total',
  'workflow.freshness.days',
  'workflow.freshness.outdated',
  'workflow.review.overdue',
  'a14.hand.error.more',
  'a16.offline.downloads.total',
  'a16.offline.errors.manyWaiting',
  'access.overview.row.items',
  'admin.sessions.ended',
  'automation.usage.enableRefused',
  'automation.usage.enabledCount',
  'c4.scene.extend.max',
  'c4b.long.overtimeValue',
  'c4c.end.startBreakMinutes',
  'counter.skippedMany',
  'deletions.daysLeft',
  'duplicate.done',
  'editor.block.cards.count',
  'editor.block.selected',
  'focEnd.offer.line',
  'guest.badge',
  'l7f.resurface.repaired',
  'l7g.exposure.tooShort',
  'offline.stale.count',
  'outline.truncated',
  's5-rv5x-importer.contents.sectionCount',
  'terms.count',
  'vaultkeys.atrest.error.short',
  'canvas.minimap.summary',
  'studios.dual.exportSuccess',
  'studios.repr.cardsCount',
  'studios.spatial.historyCount',
  'template.multi.count',
  'template.nav.deleteBreaks',
  'template.pack.summary',
  'template.readiness.blocked',
  'template.release.more',
  'template.save.too-large',
  'template.transfer.copied',
  'vault.erase.done',
  'vault.file.deleteUsed',
  'vault.files.orphansButton',
  'vault.files.orphansTitle',
  'vault.import.unresolved',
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

const DUR_ARGS = ['minutes','mins','min','days','day','hours','hour','hrs','seconds','secs','weeks','week','months','month','years','year']

/** The duration arguments of a message, all set to the count under test. */
const sayDur = (key: string, n: number) => {
  const extra: Record<string, number> = {}
  for (const a of DUR_ARGS) extra[a] = n
  return say(key, n, extra)
}


/**
 * Arabic duration messages that were frozen in one form and now select on the span.
 * A span of time is outside the ratchet (its argument is not `count`), so this list is the
 * only place that pins it.
 */
const DURATION_SWEPT = [
  'a11.weakness.forecast.inDays',
  'a14.hand.plan.blockMinutes',
  'a14.hand.plan.unplaced',
  'agenda.row.focus',
  'agenda.row.focusDone',
  'ambient.presets.switched',
  'arena.nemesis.score',
  'arena.progress.perCard',
  'arena.settlement.streakMany',
  'arena.settlement.streakOne',
  'auditTrail.retention.line',
  'backup.health.banner-days',
  'billing.payment.overdue',
  'billing.records.currency.window',
  'billing.records.refusal.currency-window',
  'c4.scene.daySplit.line',
  'c4.scene.dayTotals.row',
  'c4.scene.dim.restored',
  'c4.scene.extend.max',
  'c4.scene.extend.minutes',
  'c4.scene.extend.planned',
  'c4b.long.dayRow',
  'c8.rp.age',
  'capture.a11y.sheet.voice.stopped',
  'capture.i18n.share.nextAttempt',
  'capture.i18n.share.payloadKept',
  'capture.i18n.share.removedAfter',
  'capture.limit.wait',
  'capture.mail.rotated',
  'capture.reliability.mergeUndo',
  'capture.reliability.staleQueue',
  'capture.settings.rotationWarning',
  'capture.undo.deleted',
  'chunks.fold.overdue',
  'dash.glimpse.plus7',
  'dash.quick.title',
  'dash.stat.best',
  'dash.stats.bestOf',
  'dash.timeline.empty',
  'diagnostics.stale',
  'exam.content.templates.meta',
  'exam.oral.retention.days',
  'exam.profiles.minutes',
  'exam.result.timeUsed',
  'exam.resume.timeLeft',
  'exam.retake.perDay',
  'focWeek.pvd.minutes',
  'focWeek.pvd.unplanned',
  'focWeek.suggest.shorter',
  'focus.history.week',
  'focus.notice.sessionEnded',
  'focus.wrapup.breaksLine',
  'focusGoal.nextBlock',
  'focusGoal.overLine',
  'focusGoal.remainingLine',
  'focusGoal.restDayMinutes',
  'habits.insights.window',
  'habits.offer.line',
  'habits.routine.next',
  'habits.time.last30',
  'health.empty.body',
  'idle.discard',
  'idle.title',
  'index.build.estimate',
  'l11b.goal.suggestion',
  'l11b.history.retention',
  'l11b.selection.part.dueBy',
  'l11b.unsub.undoClosed',
  'l26.tz.drift',
  'l6.catchUp.body',
  'l6.catchUp.clearNow',
  'l6.catchUp.clearRaised',
  'l6.catchUp.plus',
  'l6.closeOut.left',
  'l6.pace.default',
  'l6.pace.noDays',
  'l6.pace.over',
  'l6.pace.own',
  'l6.pace.perDay',
  'l6.reader.keepAwake.released-idle',
  'l6.sourceTrash.note',
  'l6.stats.weeks',
  'l6rs.ledger.readyForSrs',
  'l7.admin.danger.delete.body',
  'l7.admin.danger.delete.pending',
  'l7.admin.danger.delete.schedule',
  'l7.admin.members.endDate.warn',
  'l7.admin.members.remove.restore',
  'l7.admin.plan.current.freshness',
  'l7.admin.plan.over.clearWindow',
  'l7.review.summary.speedSprint',
  'l7.siteReview.age',
  'l7.wmg.delivery.trimmed',
  'l7.wmg.rotate.confirm',
  'l7b.sessions.timer',
  'l7d.resurface.explain',
  'l7h.idle.sentence',
  'l9.catalogue.band.over20',
  'l9.catalogue.hours.estimate',
  'l9.outline.health.counts',
  'l9.outline.lesson',
  'l9.outline.plan.short',
  'l9.outline.plan.summary',
  'l9.outline.plan.week',
  'l9.outline.print.counts',
  'l9.outline.progress.remaining',
  'l9.outline.progresspage.module.remaining',
  'l9.outline.summary',
  'l9.preview.facts',
  'l9.rec.window.active',
  'l9.rec.window.readable',
  'l9.tutor.err.too_short',
  'lmsd.queue.waited',
  'logs.debug.ttl',
  'marketplace.filter.recent',
  'nearby.pair.expiresIn',
  'nearby.session.duration',
  'notifications.extras.history.retention',
  'path.effort',
  'placementCheck.meta',
  'planShare.view.dailyTarget',
  'planShare.view.daysRemaining',
  'planner.day.blocksCount',
  'planner.day.blocksCountOne',
  'planner.day.blocksMinutes',
  'privacy.guest.duration',
  'privacy.guest.intro',
  'privacy.guest.window',
  'privacy.lock.delay.15m',
  'privacy.lock.delay.5m',
  'region.jump',
  'region.policy',
  'resurface.item.line',
  'resurface.undo.offer',
  'rooms.queue.offer',
  's57.successiverelearninghud.20',
  's57.techniqueaudithud.18',
  's57.techniqueaudithud.25',
  's6ak.secrets.rehearsalDue',
  's6d.bulk.undoWindow',
  'support.case.retention',
  'template.action.startedFocus',
  'template.widget.studyTimer.minutes',
  'vaultitems.expiry.d30',
  'vaultitems.expiry.d7',
  'vaultitems.totp.code',
]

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

  it('agrees the noun in the billing and dash lanes', () => {
    expect(say('billing.count.invoices', 0)).toBe('لا فواتير')
    expect(say('billing.count.invoices', 2)).toBe('فاتورتان')
    expect(say('billing.count.invoices', 11)).toBe('11 فاتورةً')
    expect(say('billing.count.invoices', 100)).toBe('100 فاتورة')
    expect(say('billing.count.due', 0)).toBe('لا فواتير مستحقة')
    expect(say('billing.count.due', 2)).toBe('فاتورتان مستحقتان')
    expect(say('billing.count.due', 11)).toBe('11 فاتورةً مستحقة')
    expect(say('billing.count.due', 100)).toBe('100 فاتورة مستحقة')
    expect(say('billing.count.overdue', 2)).toBe('فاتورتان متأخرتان')
    expect(say('billing.count.overdue', 100)).toBe('100 فاتورة متأخرة')
    expect(say('billing.count.paid', 2)).toBe('فاتورتان مدفوعتان')
    expect(say('billing.count.paid', 11)).toBe('11 فاتورةً مدفوعة')
    expect(say('billing.usage.automation.dropped', 0)).toBe(
      'لم يُحتجز أي تشغيل هذا الشهر لأن حد التشغيل قد بلغ.',
    )
    expect(say('billing.usage.automation.dropped', 2)).toBe(
      'تم احتجاز تشغيلين هذا الشهر لأن حد التشغيل قد بلغ.',
    )
    expect(say('billing.usage.automation.dropped', 11)).toBe(
      'تم احتجاز 11 تشغيلًا هذا الشهر لأن حد التشغيل قد بلغ.',
    )
    expect(say('billing.usage.automation.enabled.uncapped', 0)).toBe('لا قواعد أتمتة مفعّلة')
    expect(say('billing.usage.automation.enabled.uncapped', 2)).toBe('قاعدتا أتمتة مفعّلتان')
    expect(say('billing.usage.automation.enabled.uncapped', 11)).toBe('11 قاعدةَ أتمتةٍ مفعّلة')
    expect(say('dash.loop.pastTarget', 0)).toBe('لا مراجعات اليوم، والهدف 7')
    expect(say('dash.loop.pastTarget', 2)).toBe('مراجعتان اليوم، تجاوزتا الهدف وهو 7')
    expect(say('dash.loop.pastTarget', 11)).toBe('11 مراجعةً اليوم، تجاوزت الهدف وهو 7')
    expect(say('dash.quick.graded', 0)).toBe('لم تُقيَّم أي بطاقة')
    expect(say('dash.quick.graded', 2)).toBe('تم تقييم بطاقتين')
    expect(say('dash.quick.graded', 11)).toBe('تم تقييم 11 بطاقةً')
    expect(say('dash.quick.graded', 100)).toBe('تم تقييم 100 بطاقة')
  })

  it('agrees the noun in the database lane', () => {
    expect(say('database.bulk.counts', 0)).toBe('لا صفوف محددة (7 صفوف خارج النافذة الحالية)')
    expect(say('database.bulk.counts', 1)).toBe('صف واحد محدد (7 صفوف خارج النافذة الحالية)')
    expect(say('database.bulk.counts', 2)).toBe('صفان محددان (7 صفوف خارج النافذة الحالية)')
    expect(say('database.bulk.counts', 3)).toBe('3 صفوف محددة (7 صفوف خارج النافذة الحالية)')
    expect(say('database.bulk.counts', 11)).toBe('11 صفًا محددًا (7 صفوف خارج النافذة الحالية)')
    expect(say('database.bulk.counts', 100)).toBe('100 صف محدد (7 صفوف خارج النافذة الحالية)')
    expect(say('database.bulk.review', 0)).toBe('لا صفوف قابلة للتغيير، ورُفض 7 صفوف. تتأثر 7 صفحات بما فيها الصفحات الفرعية عند الحذف أو الاستعادة.')
    expect(say('database.bulk.review', 1)).toBe('صف واحد قابل للتغيير، ورُفض 7 صفوف. تتأثر 7 صفحات بما فيها الصفحات الفرعية عند الحذف أو الاستعادة.')
    expect(say('database.bulk.review', 2)).toBe('صفان قابلان للتغيير، ورُفض 7 صفوف. تتأثر 7 صفحات بما فيها الصفحات الفرعية عند الحذف أو الاستعادة.')
    expect(say('database.bulk.review', 3)).toBe('3 صفوف قابلة للتغيير، ورُفض 7 صفوف. تتأثر 7 صفحات بما فيها الصفحات الفرعية عند الحذف أو الاستعادة.')
    expect(say('database.bulk.review', 11)).toBe('11 صفًا قابلًا للتغيير، ورُفض 7 صفوف. تتأثر 7 صفحات بما فيها الصفحات الفرعية عند الحذف أو الاستعادة.')
    expect(say('database.bulk.review', 100)).toBe('100 صف قابل للتغيير، ورُفض 7 صفوف. تتأثر 7 صفحات بما فيها الصفحات الفرعية عند الحذف أو الاستعادة.')
    expect(say('database.importNew.warnings', 0)).toBe('لا ملاحظات: بعض الإعدادات أشارت إلى عناصر غير موجودة وأُسقطت.')
    expect(say('database.importNew.warnings', 1)).toBe('ملاحظة واحدة: بعض الإعدادات أشارت إلى عناصر غير موجودة وأُسقطت.')
    expect(say('database.importNew.warnings', 2)).toBe('ملاحظتان: بعض الإعدادات أشارت إلى عناصر غير موجودة وأُسقطت.')
    expect(say('database.importNew.warnings', 3)).toBe('3 ملاحظات: بعض الإعدادات أشارت إلى عناصر غير موجودة وأُسقطت.')
    expect(say('database.importNew.warnings', 11)).toBe('11 ملاحظةً: بعض الإعدادات أشارت إلى عناصر غير موجودة وأُسقطت.')
    expect(say('database.importNew.warnings', 100)).toBe('100 ملاحظة: بعض الإعدادات أشارت إلى عناصر غير موجودة وأُسقطت.')
    expect(say('database.views.relationDangling', 0)).toBe('لا علاقات مفقودة')
    expect(say('database.views.relationDangling', 1)).toBe('علاقة واحدة مفقودة')
    expect(say('database.views.relationDangling', 2)).toBe('علاقتان مفقودتان')
    expect(say('database.views.relationDangling', 3)).toBe('3 علاقات مفقودة')
    expect(say('database.views.relationDangling', 11)).toBe('11 علاقةً مفقودة')
    expect(say('database.views.relationDangling', 100)).toBe('100 علاقة مفقودة')
    expect(say('database.xlsx.warn.error_cell', 0)).toBe('لم تُترك أي خلية فيها أخطاء Excel فارغة')
    expect(say('database.xlsx.warn.error_cell', 1)).toBe('تُركت خلية واحدة فيها أخطاء Excel فارغة')
    expect(say('database.xlsx.warn.error_cell', 2)).toBe('تُركت خليتان فيهما أخطاء Excel فارغة')
    expect(say('database.xlsx.warn.error_cell', 3)).toBe('تُركت 3 خلايا فيها أخطاء Excel فارغة')
    expect(say('database.xlsx.warn.error_cell', 11)).toBe('تُركت 11 خليةً فيها أخطاء Excel فارغة')
    expect(say('database.xlsx.warn.error_cell', 100)).toBe('تُركت 100 خلية فيها أخطاء Excel فارغة')
    expect(say('database.xlsx.warn.fake_leap_day', 0)).toBe('لا خلايا تحمل 29 فبراير 1900، وهو تاريخ اخترعه Excel، فلم يُستورد شيء.')
    expect(say('database.xlsx.warn.fake_leap_day', 1)).toBe('خلية واحدة تحمل 29 فبراير 1900، وهو تاريخ اخترعه Excel. استُوردت كرقم.')
    expect(say('database.xlsx.warn.fake_leap_day', 2)).toBe('خليتان تحملان 29 فبراير 1900، وهو تاريخ اخترعه Excel. استُوردتا كرقمين.')
    expect(say('database.xlsx.warn.fake_leap_day', 3)).toBe('3 خلايا تحمل 29 فبراير 1900، وهو تاريخ اخترعه Excel. استُوردت كأرقام.')
    expect(say('database.xlsx.warn.fake_leap_day', 11)).toBe('11 خليةً تحمل 29 فبراير 1900، وهو تاريخ اخترعه Excel. استُوردت كأرقام.')
    expect(say('database.xlsx.warn.fake_leap_day', 100)).toBe('100 خلية تحمل 29 فبراير 1900، وهو تاريخ اخترعه Excel. استُوردت كأرقام.')
    expect(say('database.xlsx.warn.merged', 0)).toBe('لم يُلغَ دمج أي نطاق: تبقى القيمة في الخلية العلوية اليسرى.')
    expect(say('database.xlsx.warn.merged', 1)).toBe('أُلغي دمج نطاق واحد: تبقى القيمة في الخلية العلوية اليسرى.')
    expect(say('database.xlsx.warn.merged', 2)).toBe('أُلغي دمج نطاقين: تبقى القيمة في الخلية العلوية اليسرى.')
    expect(say('database.xlsx.warn.merged', 3)).toBe('أُلغي دمج 3 نطاقات: تبقى القيمة في الخلية العلوية اليسرى.')
    expect(say('database.xlsx.warn.merged', 11)).toBe('أُلغي دمج 11 نطاقًا: تبقى القيمة في الخلية العلوية اليسرى.')
    expect(say('database.xlsx.warn.merged', 100)).toBe('أُلغي دمج 100 نطاق: تبقى القيمة في الخلية العلوية اليسرى.')
  })

  it('agrees the noun in the reading (s5rv5y) lane', () => {
    expect(say('s5rv5y.hl.selected', 0)).toBe('لا شيء محدد')
    expect(say('s5rv5y.hl.selected', 1)).toBe('عنصر واحد محدد')
    expect(say('s5rv5y.hl.selected', 2)).toBe('عنصران محددان')
    expect(say('s5rv5y.hl.selected', 3)).toBe('3 عناصر محددة')
    expect(say('s5rv5y.hl.selected', 11)).toBe('11 عنصرًا محددًا')
    expect(say('s5rv5y.hl.selected', 100)).toBe('100 عنصر محدد')
    expect(say('s5rv5y.tools.endnotes', 0)).toBe('لن تنتقل أي حاشية إلى آخر المستند.')
    expect(say('s5rv5y.tools.endnotes', 1)).toBe('ستنتقل حاشية واحدة إلى آخر المستند.')
    expect(say('s5rv5y.tools.endnotes', 2)).toBe('ستنتقل حاشيتان إلى آخر المستند.')
    expect(say('s5rv5y.tools.endnotes', 3)).toBe('ستنتقل 3 حواشٍ إلى آخر المستند.')
    expect(say('s5rv5y.tools.endnotes', 11)).toBe('ستنتقل 11 حاشيةً إلى آخر المستند.')
    expect(say('s5rv5y.tools.endnotes', 100)).toBe('ستنتقل 100 حاشية إلى آخر المستند.')
    expect(say('s5rv5y.tools.libraryCounts', 0)).toBe('لا شذرات: 7')
    expect(say('s5rv5y.tools.libraryCounts', 1)).toBe('شذرة واحدة: 7')
    expect(say('s5rv5y.tools.libraryCounts', 2)).toBe('شذرتان: 7')
    expect(say('s5rv5y.tools.libraryCounts', 3)).toBe('3 شذرات: 7')
    expect(say('s5rv5y.tools.libraryCounts', 11)).toBe('11 شذرةً: 7')
    expect(say('s5rv5y.tools.libraryCounts', 100)).toBe('100 شذرة: 7')
  })

  it('agrees the noun in the settings lane', () => {
    expect(say('settings.appearance.contrastMarks.summaryMixed', 0)).toBe('بعض المظاهر لا تلبي 7 في أي فحص. التفاصيل أدناه.')
    expect(say('settings.appearance.contrastMarks.summaryMixed', 1)).toBe('بعض المظاهر لا تلبي 7 في فحص واحد. التفاصيل أدناه.')
    expect(say('settings.appearance.contrastMarks.summaryMixed', 2)).toBe('بعض المظاهر لا تلبي 7 في فحصين. التفاصيل أدناه.')
    expect(say('settings.appearance.contrastMarks.summaryMixed', 3)).toBe('بعض المظاهر لا تلبي 7 في 3 فحوص. التفاصيل أدناه.')
    expect(say('settings.appearance.contrastMarks.summaryMixed', 11)).toBe('بعض المظاهر لا تلبي 7 في 11 فحصًا. التفاصيل أدناه.')
    expect(say('settings.appearance.contrastMarks.summaryMixed', 100)).toBe('بعض المظاهر لا تلبي 7 في 100 فحص. التفاصيل أدناه.')
    expect(say('settings.fsrs.msg.personalizedRescheduled', 0)).toBe(' ولم تُعَد جدولة أي بطاقة')
    expect(say('settings.fsrs.msg.personalizedRescheduled', 1)).toBe(' وأُعيدت جدولة بطاقة واحدة')
    expect(say('settings.fsrs.msg.personalizedRescheduled', 2)).toBe(' وأُعيدت جدولة بطاقتين')
    expect(say('settings.fsrs.msg.personalizedRescheduled', 3)).toBe(' وأُعيدت جدولة 3 بطاقات')
    expect(say('settings.fsrs.msg.personalizedRescheduled', 11)).toBe(' وأُعيدت جدولة 11 بطاقةً')
    expect(say('settings.fsrs.msg.personalizedRescheduled', 100)).toBe(' وأُعيدت جدولة 100 بطاقة')
    expect(say('settings.fsrs.msg.rescheduled', 0)).toBe(' (لم تُعَد جدولة أي بطاقة)')
    expect(say('settings.fsrs.msg.rescheduled', 1)).toBe(' (أُعيدت جدولة بطاقة واحدة)')
    expect(say('settings.fsrs.msg.rescheduled', 2)).toBe(' (أُعيدت جدولة بطاقتين)')
    expect(say('settings.fsrs.msg.rescheduled', 3)).toBe(' (أُعيدت جدولة 3 بطاقات)')
    expect(say('settings.fsrs.msg.rescheduled', 11)).toBe(' (أُعيدت جدولة 11 بطاقةً)')
    expect(say('settings.fsrs.msg.rescheduled', 100)).toBe(' (أُعيدت جدولة 100 بطاقة)')
    expect(say('settings.scheduler.format.reviews', 0)).toBe('لا مراجعات')
    expect(say('settings.scheduler.format.reviews', 1)).toBe('مراجعة واحدة')
    expect(say('settings.scheduler.format.reviews', 2)).toBe('مراجعتان')
    expect(say('settings.scheduler.format.reviews', 3)).toBe('3 مراجعات')
    expect(say('settings.scheduler.format.reviews', 11)).toBe('11 مراجعةً')
    expect(say('settings.scheduler.format.reviews', 100)).toBe('100 مراجعة')
  })

  it('agrees the noun in the metrics lane', () => {
    expect(say('metrics.bridge-row', 0)).toBe('الإزالة لا تضيف أي مجموعة')
    expect(say('metrics.bridge-row', 1)).toBe('الإزالة تضيف مجموعة واحدة')
    expect(say('metrics.bridge-row', 2)).toBe('الإزالة تضيف مجموعتين')
    expect(say('metrics.bridge-row', 3)).toBe('الإزالة تضيف 3 مجموعات')
    expect(say('metrics.bridge-row', 11)).toBe('الإزالة تضيف 11 مجموعةً')
    expect(say('metrics.bridge-row', 100)).toBe('الإزالة تضيف 100 مجموعة')
    expect(say('metrics.components', 0)).toBe('لا مجموعات منفصلة')
    expect(say('metrics.components', 1)).toBe('مجموعة واحدة منفصلة')
    expect(say('metrics.components', 2)).toBe('مجموعتان منفصلتان')
    expect(say('metrics.components', 3)).toBe('3 مجموعات منفصلة')
    expect(say('metrics.components', 11)).toBe('11 مجموعةً منفصلة')
    expect(say('metrics.components', 100)).toBe('100 مجموعة منفصلة')
    expect(say('metrics.pages', 0)).toBe('لا صفحات، و7 صفحات منها بروابط')
    expect(say('metrics.pages', 1)).toBe('صفحة واحدة، و7 صفحات منها بروابط')
    expect(say('metrics.pages', 2)).toBe('صفحتان، و7 صفحات منها بروابط')
    expect(say('metrics.pages', 3)).toBe('3 صفحات، و7 صفحات منها بروابط')
    expect(say('metrics.pages', 11)).toBe('11 صفحةً، و7 صفحات منها بروابط')
    expect(say('metrics.pages', 100)).toBe('100 صفحة، و7 صفحات منها بروابط')
    expect(say('metrics.pairs', 0)).toBe('لا أزواج')
    expect(say('metrics.pairs', 1)).toBe('زوج واحد')
    expect(say('metrics.pairs', 2)).toBe('زوجان')
    expect(say('metrics.pairs', 3)).toBe('3 أزواج')
    expect(say('metrics.pairs', 11)).toBe('11 زوجًا')
    expect(say('metrics.pairs', 100)).toBe('100 زوج')
    expect(say('metrics.singletons', 0)).toBe('لا صفحات وحدها')
    expect(say('metrics.singletons', 1)).toBe('صفحة واحدة وحدها')
    expect(say('metrics.singletons', 2)).toBe('صفحتان وحدها')
    expect(say('metrics.singletons', 3)).toBe('3 صفحات وحدها')
    expect(say('metrics.singletons', 11)).toBe('11 صفحةً وحدها')
    expect(say('metrics.singletons', 100)).toBe('100 صفحة وحدها')
    expect(say('metrics.topic-row', 0)).toBe('7: لا صفحات')
    expect(say('metrics.topic-row', 1)).toBe('7: صفحة واحدة')
    expect(say('metrics.topic-row', 2)).toBe('7: صفحتان')
    expect(say('metrics.topic-row', 3)).toBe('7: 3 صفحات')
    expect(say('metrics.topic-row', 11)).toBe('7: 11 صفحةً')
    expect(say('metrics.topic-row', 100)).toBe('7: 100 صفحة')
  })

  it('agrees the noun in the vault lane', () => {
    expect(say('privatevault.list.damaged', 0)).toBe('لا ملاحظات محكمة تعذّر فتحها')
    expect(say('privatevault.list.damaged', 1)).toBe('تعذّر فتح ملاحظة محكمة واحدة وهي مخفية')
    expect(say('privatevault.list.damaged', 2)).toBe('تعذّر فتح ملاحظتين محكمتين وهما مخفيتان')
    expect(say('privatevault.list.damaged', 3)).toBe('تعذّر فتح 3 ملاحظات محكمة وهي مخفية')
    expect(say('privatevault.list.damaged', 11)).toBe('تعذّر فتح 11 ملاحظةً محكمة وهي مخفية')
    expect(say('privatevault.list.damaged', 100)).toBe('تعذّر فتح 100 ملاحظة محكمة وهي مخفية')
    expect(say('privatevault.unlock.notice', 0)).toBe('لا محاولات خاطئة منذ آخر فتح')
    expect(say('privatevault.unlock.notice', 1)).toBe('محاولة خاطئة واحدة منذ آخر فتح، وآخرها في 7')
    expect(say('privatevault.unlock.notice', 2)).toBe('محاولتان خاطئتان منذ آخر فتح، وآخرتاهما في 7')
    expect(say('privatevault.unlock.notice', 3)).toBe('3 محاولات خاطئة منذ آخر فتح، وآخرها في 7')
    expect(say('privatevault.unlock.notice', 11)).toBe('11 محاولةً خاطئة منذ آخر فتح، وآخرها في 7')
    expect(say('privatevault.unlock.notice', 100)).toBe('100 محاولة خاطئة منذ آخر فتح، وآخرها في 7')
  })

  it('agrees the noun in the rooms lane', () => {
    expect(say('rooms.participants.cards', 0)).toBe('لا بطاقات')
    expect(say('rooms.participants.cards', 1)).toBe('بطاقة واحدة')
    expect(say('rooms.participants.cards', 2)).toBe('بطاقتان')
    expect(say('rooms.participants.cards', 3)).toBe('3 بطاقات')
    expect(say('rooms.participants.cards', 11)).toBe('11 بطاقةً')
    expect(say('rooms.participants.cards', 100)).toBe('100 بطاقة')
  })

  it('agrees the noun in the c6 lane', () => {
    expect(say('c6.server.manifest', 0)).toBe('لا مسارات في البيان، و7 مسارات مطابقة')
    expect(say('c6.server.manifest', 1)).toBe('مسار واحد في البيان، و7 مسارات مطابقة')
    expect(say('c6.server.manifest', 2)).toBe('مساران في البيان، و7 مسارات مطابقة')
    expect(say('c6.server.manifest', 3)).toBe('3 مسارات في البيان، و7 مسارات مطابقة')
    expect(say('c6.server.manifest', 11)).toBe('11 مسارًا في البيان، و7 مسارات مطابقة')
    expect(say('c6.server.manifest', 100)).toBe('100 مسار في البيان، و7 مسارات مطابقة')
  })

  it('agrees the noun in the design lane', () => {
    expect(say('design.contrast.failBody', 0)).toBe('لا يفشل أي زوج مطلوب. جرّب الإصلاح التلقائي.')
    expect(say('design.contrast.failBody', 1)).toBe('زوج واحد من الأزواج المطلوبة يفشل. جرّب الإصلاح التلقائي.')
    expect(say('design.contrast.failBody', 2)).toBe('زوجان من الأزواج المطلوبة يفشلان. جرّب الإصلاح التلقائي.')
    expect(say('design.contrast.failBody', 3)).toBe('3 أزواج مطلوبة تفشل. جرّب الإصلاح التلقائي.')
    expect(say('design.contrast.failBody', 11)).toBe('11 زوجًا مطلوبًا يفشل. جرّب الإصلاح التلقائي.')
    expect(say('design.contrast.failBody', 100)).toBe('100 زوج مطلوب يفشل. جرّب الإصلاح التلقائي.')
    expect(say('design.export.clean', 0)).toBe('لا حالة جهاز: لم يُفحص أي حقل.')
    expect(say('design.export.clean', 1)).toBe('لا حالة جهاز: فُحص حقل واحد، ولا شيء منه موجود.')
    expect(say('design.export.clean', 2)).toBe('لا حالة جهاز: فُحص حقلان، ولا شيء منهما موجود.')
    expect(say('design.export.clean', 3)).toBe('لا حالة جهاز: فُحص 3 حقول، ولا شيء منها موجود.')
    expect(say('design.export.clean', 11)).toBe('لا حالة جهاز: فُحص 11 حقلًا، ولا شيء منها موجود.')
    expect(say('design.export.clean', 100)).toBe('لا حالة جهاز: فُحص 100 حقل، ولا شيء منها موجود.')
    expect(say('design.fixed', 0)).toBe('لم يُطبَّق أي تعديل')
    expect(say('design.fixed', 1)).toBe('طُبّق تعديل واحد')
    expect(say('design.fixed', 2)).toBe('طُبّق تعديلان')
    expect(say('design.fixed', 3)).toBe('طُبّق 3 تعديلات')
    expect(say('design.fixed', 11)).toBe('طُبّق 11 تعديلًا')
    expect(say('design.fixed', 100)).toBe('طُبّق 100 تعديل')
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
    expect(say('s4l.audio-commute.tmrQueued', 1)).toBe(
      'أُضيفت بطاقة واحدة إلى إعادة النوم الليلة',
    )
    expect(say('s4l.audio-commute.tmrQueued', 100)).toBe('أُضيفت 100 بطاقة إلى إعادة النوم الليلة')
  })
})

describe('swept Arabic duration messages', () => {
  it.each(DURATION_SWEPT)('%s selects on its duration and renders cleanly at every category', (key) => {
    const template = arabic(key)
    expect(hasPlural(template)).toBe(true)
    expect(validateMessage('ar', template)).toEqual([])
    for (const n of [0, 1, 2, 3, 10, 11, 100]) {
      const out = sayDur(key, n)
      expect(out).not.toContain('{')
      expect(out.trim().length).toBeGreaterThan(0)
    }
  })

  it('renders the duration spans in the right case at every category', () => {
    expect(sayDur('capture.mail.rotated', 0)).toBe('يبقى العنوان القديم يعمل 0 ساعة.')
    expect(sayDur('capture.mail.rotated', 2)).toBe('يبقى العنوان القديم يعمل ساعتين.')
    expect(sayDur('capture.mail.rotated', 3)).toBe('يبقى العنوان القديم يعمل 3 ساعات.')
    expect(sayDur('capture.mail.rotated', 11)).toBe('يبقى العنوان القديم يعمل 11 ساعةً.')
    expect(sayDur('support.case.retention', 0)).toBe('تحتفظ القضية به 0 يوم ثم تحذفه.')
    expect(sayDur('support.case.retention', 2)).toBe('تحتفظ القضية به يومين ثم تحذفه.')
    expect(sayDur('support.case.retention', 3)).toBe('تحتفظ القضية به 3 أيام ثم تحذفه.')
    expect(sayDur('support.case.retention', 11)).toBe('تحتفظ القضية به 11 يومًا ثم تحذفه.')
    expect(sayDur('privacy.lock.delay.5m', 0)).toBe('بعد 0 دقيقة')
    expect(sayDur('privacy.lock.delay.5m', 2)).toBe('بعد دقيقتين')
    expect(sayDur('privacy.lock.delay.5m', 3)).toBe('بعد 3 دقائق')
    expect(sayDur('privacy.lock.delay.5m', 11)).toBe('بعد 11 دقيقةً')
    expect(sayDur('capture.undo.deleted', 0)).toBe('حُذف. يمكنك التراجع خلال 0 ثانية.')
    expect(sayDur('capture.undo.deleted', 2)).toBe('حُذف. يمكنك التراجع خلال ثانيتين.')
    expect(sayDur('capture.undo.deleted', 3)).toBe('حُذف. يمكنك التراجع خلال 3 ثوانٍ.')
    expect(sayDur('capture.undo.deleted', 11)).toBe('حُذف. يمكنك التراجع خلال 11 ثانيةً.')
    expect(sayDur('billing.payment.overdue', 0)).toBe('متأخرة اليوم')
    expect(sayDur('billing.payment.overdue', 2)).toBe('متأخرة بيومين')
    expect(sayDur('billing.payment.overdue', 3)).toBe('متأخرة بـ3 أيام')
    expect(sayDur('billing.payment.overdue', 11)).toBe('متأخرة بـ11 يومًا')
    expect(sayDur('l9.catalogue.band.over20', 0)).toBe('أكثر من 0 ساعة')
    expect(sayDur('l9.catalogue.band.over20', 2)).toBe('أكثر من ساعتين')
    expect(sayDur('l9.catalogue.band.over20', 3)).toBe('أكثر من 3 ساعات')
    expect(sayDur('l9.catalogue.band.over20', 11)).toBe('أكثر من 11 ساعةً')
    expect(sayDur('region.policy', 0)).toBe('تُحفظ المنطقة 0 يومًا ثم تُحذف. الفحص غير المجاب ينتظر 0 دقيقة.')
    expect(sayDur('region.policy', 2)).toBe('تُحفظ المنطقة 2 يومًا ثم تُحذف. الفحص غير المجاب ينتظر دقيقتين.')
    expect(sayDur('region.policy', 3)).toBe('تُحفظ المنطقة 3 يومًا ثم تُحذف. الفحص غير المجاب ينتظر 3 دقائق.')
    expect(sayDur('region.policy', 11)).toBe('تُحفظ المنطقة 11 يومًا ثم تُحذف. الفحص غير المجاب ينتظر 11 دقيقةً.')
    expect(sayDur('a11.weakness.forecast.inDays', 0)).toBe('بعد 0 يوم')
    expect(sayDur('a11.weakness.forecast.inDays', 2)).toBe('بعد يومين')
    expect(sayDur('a11.weakness.forecast.inDays', 3)).toBe('بعد 3 أيام')
    expect(sayDur('a11.weakness.forecast.inDays', 11)).toBe('بعد 11 يومًا')
    expect(sayDur('l6.stats.weeks', 0)).toBe('آخر 0 أسبوع')
    expect(sayDur('l6.stats.weeks', 2)).toBe('آخر أسبوعين')
    expect(sayDur('l6.stats.weeks', 3)).toBe('آخر 3 أسابيع')
    expect(sayDur('l6.stats.weeks', 11)).toBe('آخر 11 أسبوعًا')
    expect(sayDur('idle.discard', 0)).toBe('احذف 0 دقيقة من الوقت الضائع')
    expect(sayDur('idle.discard', 2)).toBe('احذف دقيقتين من الوقت الضائع')
    expect(sayDur('idle.discard', 3)).toBe('احذف 3 دقائق من الوقت الضائع')
    expect(sayDur('idle.discard', 11)).toBe('احذف 11 دقيقةً من الوقت الضائع')
    expect(sayDur('chunks.fold.overdue', 0)).toBe('متأخر 0 يوم')
    expect(sayDur('chunks.fold.overdue', 2)).toBe('متأخر يومين')
    expect(sayDur('chunks.fold.overdue', 3)).toBe('متأخر 3 أيام')
    expect(sayDur('chunks.fold.overdue', 11)).toBe('متأخر 11 يومًا')
    expect(sayDur('s6ak.secrets.rehearsalDue', 0)).toBe('مستحقة - تُجرى بروفة كل 0 شهر')
    expect(sayDur('s6ak.secrets.rehearsalDue', 2)).toBe('مستحقة - تُجرى بروفة كل شهرين')
    expect(sayDur('s6ak.secrets.rehearsalDue', 3)).toBe('مستحقة - تُجرى بروفة كل 3 أشهر')
    expect(sayDur('s6ak.secrets.rehearsalDue', 11)).toBe('مستحقة - تُجرى بروفة كل 11 شهرًا')
  })


  it('agrees the noun in the pages and notes graph', () => {
    expect(say('collections.count', 0)).toBe('لا ملاحظات')
    expect(say('collections.count', 1)).toBe('ملاحظة واحدة')
    expect(say('collections.count', 2)).toBe('ملاحظتان')
    expect(say('collections.count', 3)).toBe('3 ملاحظات')
    expect(say('collections.count', 11)).toBe('11 ملاحظةً')
    expect(say('collections.count', 100)).toBe('100 ملاحظة')
    expect(say('collections.hidden', 0)).toBe('لا ملاحظات لا يمكنك قراءتها')
    expect(say('collections.hidden', 1)).toBe('ملاحظة واحدة لا يمكنك قراءتها')
    expect(say('collections.hidden', 2)).toBe('ملاحظتان لا يمكنك قراءتهما')
    expect(say('collections.hidden', 3)).toBe('3 ملاحظات لا يمكنك قراءتها')
    expect(say('collections.hidden', 11)).toBe('11 ملاحظةً لا يمكنك قراءتها')
    expect(say('collections.hidden', 100)).toBe('100 ملاحظة لا يمكنك قراءتها')
    expect(say('collections.removed', 0)).toBe('لا ملاحظات لم تعد موجودة')
    expect(say('collections.removed', 1)).toBe('ملاحظة واحدة لم تعد موجودة')
    expect(say('collections.removed', 2)).toBe('ملاحظتان لم تعودا موجودتين')
    expect(say('collections.removed', 3)).toBe('3 ملاحظات لم تعد موجودة')
    expect(say('collections.removed', 11)).toBe('11 ملاحظةً لم تعد موجودة')
    expect(say('collections.removed', 100)).toBe('100 ملاحظة لم تعد موجودة')
    expect(say('links.type.related-count', 0)).toBe('لا روابط مرتبطة')
    expect(say('links.type.related-count', 1)).toBe('رابط واحد مرتبط')
    expect(say('links.type.related-count', 2)).toBe('رابطان مرتبطان')
    expect(say('links.type.related-count', 3)).toBe('3 روابط مرتبطة')
    expect(say('links.type.related-count', 11)).toBe('11 رابطًا مرتبطًا')
    expect(say('links.type.related-count', 100)).toBe('100 رابط مرتبط')
    expect(say('pagesWs.crumbs.overflow', 0)).toBe('لا مستويات مخفية')
    expect(say('pagesWs.crumbs.overflow', 1)).toBe('عرض مستوى مخفي واحد')
    expect(say('pagesWs.crumbs.overflow', 2)).toBe('عرض مستويين مخفيين')
    expect(say('pagesWs.crumbs.overflow', 3)).toBe('عرض 3 مستويات مخفية')
    expect(say('pagesWs.crumbs.overflow', 11)).toBe('عرض 11 مستوى مخفيًا')
    expect(say('pagesWs.crumbs.overflow', 100)).toBe('عرض 100 مستوى مخفي')
    expect(say('path.mastered', 0)).toBe('لا صفحات لديها سجل إتقان')
    expect(say('path.mastered', 1)).toBe('صفحة واحدة لديها سجل إتقان')
    expect(say('path.mastered', 2)).toBe('صفحتان لديهما سجل إتقان')
    expect(say('path.mastered', 3)).toBe('3 صفحات لديها سجل إتقان')
    expect(say('path.mastered', 11)).toBe('11 صفحةً لديها سجل إتقان')
    expect(say('path.mastered', 100)).toBe('100 صفحة لديها سجل إتقان')
    expect(say('path.plan-count', 0)).toBe('لا خطوات في الخطة')
    expect(say('path.plan-count', 1)).toBe('خطوة واحدة في الخطة')
    expect(say('path.plan-count', 2)).toBe('خطوتان في الخطة')
    expect(say('path.plan-count', 3)).toBe('3 خطوات في الخطة')
    expect(say('path.plan-count', 11)).toBe('11 خطوةً في الخطة')
    expect(say('path.plan-count', 100)).toBe('100 خطوة في الخطة')
    expect(say('path.skipped', 0)).toBe('لا صفحات مستبعدة لأنها متقنة سابقًا')
    expect(say('path.skipped', 1)).toBe('صفحة واحدة متقنة سابقًا، مستبعدة')
    expect(say('path.skipped', 2)).toBe('صفحتان متقنتان سابقًا، مستبعدتان')
    expect(say('path.skipped', 3)).toBe('3 صفحات متقنة سابقًا، مستبعدة')
    expect(say('path.skipped', 11)).toBe('11 صفحةً متقنة سابقًا، مستبعدة')
    expect(say('path.skipped', 100)).toBe('100 صفحة متقنة سابقًا، مستبعدة')
    expect(say('path.steps', 0)).toBe('لا خطوات')
    expect(say('path.steps', 1)).toBe('خطوة واحدة')
    expect(say('path.steps', 2)).toBe('خطوتان')
    expect(say('path.steps', 3)).toBe('3 خطوات')
    expect(say('path.steps', 11)).toBe('11 خطوةً')
    expect(say('path.steps', 100)).toBe('100 خطوة')
    expect(say('related.duplicates', 0)).toBe('لا صفحات أخرى ظاهرة في قسم سابق')
    expect(say('related.duplicates', 1)).toBe('صفحة أخرى واحدة ظاهرة في قسم سابق')
    expect(say('related.duplicates', 2)).toBe('صفحتان أخريان ظاهرتان في قسم سابق')
    expect(say('related.duplicates', 3)).toBe('3 صفحات أخرى ظاهرة في قسم سابق')
    expect(say('related.duplicates', 11)).toBe('11 صفحةً أخرى ظاهرة في قسم سابق')
    expect(say('related.duplicates', 100)).toBe('100 صفحة أخرى ظاهرة في قسم سابق')
    expect(say('related.reason.tags-more', 0)).toBe('تشترك في 7 ولا شيء غيرها')
    expect(say('related.reason.tags-more', 1)).toBe('تشترك في 7 ووسم آخر')
    expect(say('related.reason.tags-more', 2)).toBe('تشترك في 7 ووسمين آخرين')
    expect(say('related.reason.tags-more', 3)).toBe('تشترك في 7 و3 وسوم أخرى')
    expect(say('related.reason.tags-more', 11)).toBe('تشترك في 7 و11 وسمًا آخر')
    expect(say('related.reason.tags-more', 100)).toBe('تشترك في 7 و100 وسم آخر')
  })


  it('agrees the noun in the reading and notes capture lanes', () => {
    expect(say('chunks.progress.files', 0)).toBe('لا ملفات: 7')
    expect(say('chunks.progress.files', 1)).toBe('ملف واحد: 7')
    expect(say('chunks.progress.files', 2)).toBe('ملفان: 7')
    expect(say('chunks.progress.files', 3)).toBe('3 ملفات: 7')
    expect(say('chunks.progress.files', 11)).toBe('11 ملفًا: 7')
    expect(say('chunks.progress.files', 100)).toBe('100 ملف: 7')
    expect(say('chunks.progress.line', 0)).toBe('لم يكتمل أي جزء، وقُرئ 7% من الصفحات')
    expect(say('chunks.progress.line', 1)).toBe('اكتمل 7 من جزء واحد، وقُرئ 7% من الصفحات')
    expect(say('chunks.progress.line', 2)).toBe('اكتمل 7 من جزأين، وقُرئ 7% من الصفحات')
    expect(say('chunks.progress.line', 3)).toBe('اكتمل 7 من 3 أجزاء، وقُرئ 7% من الصفحات')
    expect(say('chunks.progress.line', 11)).toBe('اكتمل 7 من 11 جزءًا، وقُرئ 7% من الصفحات')
    expect(say('chunks.progress.line', 100)).toBe('اكتمل 7 من 100 جزء، وقُرئ 7% من الصفحات')
    expect(say('l6u.export.preview', 0)).toBe('لا مستندات، تُحفظ باسم 7')
    expect(say('l6u.export.preview', 1)).toBe('مستند واحد، تُحفظ باسم 7')
    expect(say('l6u.export.preview', 2)).toBe('مستندان، تُحفظ باسم 7')
    expect(say('l6u.export.preview', 3)).toBe('3 مستندات، تُحفظ باسم 7')
    expect(say('l6u.export.preview', 11)).toBe('11 مستندًا، تُحفظ باسم 7')
    expect(say('l6u.export.preview', 100)).toBe('100 مستند، تُحفظ باسم 7')
    expect(say('l6u.lists.missingCount', 0)).toBe('لا مستندات في هذه القائمة لم تعد على الرف.')
    expect(say('l6u.lists.missingCount', 1)).toBe('مستند واحد في هذه القائمة لم يعد على الرف.')
    expect(say('l6u.lists.missingCount', 2)).toBe('مستندان في هذه القائمة لم يعودا على الرف.')
    expect(say('l6u.lists.missingCount', 3)).toBe('3 مستندات في هذه القائمة لم تعد على الرف.')
    expect(say('l6u.lists.missingCount', 11)).toBe('11 مستندًا في هذه القائمة لم يعد على الرف.')
    expect(say('l6u.lists.missingCount', 100)).toBe('100 مستند في هذه القائمة لم يعد على الرف.')
    expect(say('l6u.lists.pages', 0)).toBe('لا صفحات في هذه القائمة')
    expect(say('l6u.lists.pages', 1)).toBe('7 من صفحة واحدة')
    expect(say('l6u.lists.pages', 2)).toBe('7 من صفحتين')
    expect(say('l6u.lists.pages', 3)).toBe('7 من 3 صفحات')
    expect(say('l6u.lists.pages', 11)).toBe('7 من 11 صفحةً')
    expect(say('l6u.lists.pages', 100)).toBe('7 من 100 صفحة')
    expect(say('l6u.next.skippedCount', 0)).toBe('لا شيء متخطى. التخطي لا يمسّ القائمة.')
    expect(say('l6u.next.skippedCount', 1)).toBe('صفحة واحدة متخطّاة. التخطي لا يمسّ القائمة.')
    expect(say('l6u.next.skippedCount', 2)).toBe('صفحتان متخطّاتان. التخطي لا يمسّ القائمة.')
    expect(say('l6u.next.skippedCount', 3)).toBe('3 صفحات متخطّاة. التخطي لا يمسّ القائمة.')
    expect(say('l6u.next.skippedCount', 11)).toBe('11 صفحةً متخطّاة. التخطي لا يمسّ القائمة.')
    expect(say('l6u.next.skippedCount', 100)).toBe('100 صفحة متخطّاة. التخطي لا يمسّ القائمة.')
    expect(say('notes.paths.deeper', 0)).toBe('لا ملاحظات أعمق')
    expect(say('notes.paths.deeper', 1)).toBe('ملاحظة واحدة أعمق')
    expect(say('notes.paths.deeper', 2)).toBe('ملاحظتان أعمق')
    expect(say('notes.paths.deeper', 3)).toBe('3 ملاحظات أعمق')
    expect(say('notes.paths.deeper', 11)).toBe('11 ملاحظةً أعمق')
    expect(say('notes.paths.deeper', 100)).toBe('100 ملاحظة أعمق')
    expect(say('notes.transfer.preview.issues', 0)).toBe('لا أمور تحتاج انتباهك')
    expect(say('notes.transfer.preview.issues', 1)).toBe('أمر واحد يحتاج انتباهك')
    expect(say('notes.transfer.preview.issues', 2)).toBe('أمران يحتاجان انتباهك')
    expect(say('notes.transfer.preview.issues', 3)).toBe('3 أمور تحتاج انتباهك')
    expect(say('notes.transfer.preview.issues', 11)).toBe('11 أمرًا يحتاج انتباهك')
    expect(say('notes.transfer.preview.issues', 100)).toBe('100 أمر يحتاج انتباهك')
    expect(say('notes.transfer.preview.unrepresentable', 0)).toBe('لا أمور في الملف لا يمكن الاحتفاظ بها')
    expect(say('notes.transfer.preview.unrepresentable', 1)).toBe('أمر واحد في الملف لا يمكن الاحتفاظ به')
    expect(say('notes.transfer.preview.unrepresentable', 2)).toBe('أمران في الملف لا يمكن الاحتفاظ بهما')
    expect(say('notes.transfer.preview.unrepresentable', 3)).toBe('3 أمور في الملف لا يمكن الاحتفاظ بها')
    expect(say('notes.transfer.preview.unrepresentable', 11)).toBe('11 أمرًا في الملف لا يمكن الاحتفاظ به')
    expect(say('notes.transfer.preview.unrepresentable', 100)).toBe('100 أمر في الملف لا يمكن الاحتفاظ به')
    expect(say('s5.reading-callers.epub.losses', 0)).toBe('لم تُفقد أي ملاحظة نصّها في هذا الكتاب')
    expect(say('s5.reading-callers.epub.losses', 1)).toBe('فقدت ملاحظة واحدة نصّها في هذا الكتاب')
    expect(say('s5.reading-callers.epub.losses', 2)).toBe('فقدت ملاحظتان نصّهما في هذا الكتاب')
    expect(say('s5.reading-callers.epub.losses', 3)).toBe('فقدت 3 ملاحظات نصّها في هذا الكتاب')
    expect(say('s5.reading-callers.epub.losses', 11)).toBe('فقدت 11 ملاحظةً نصّها في هذا الكتاب')
    expect(say('s5.reading-callers.epub.losses', 100)).toBe('فقدت 100 ملاحظة نصّها في هذا الكتاب')
  })


  it('agrees the noun in the preferences, destructive, audit and permission lanes', () => {
    expect(say('ambient.prefs.creditsErrors', 0)).toBe('لا أسطر أصول تحتاج مراجعة قبل أن يشحنها هذا البناء')
    expect(say('ambient.prefs.creditsErrors', 1)).toBe('سطر أصول واحد يحتاج مراجعة قبل أن يشحنه هذا البناء')
    expect(say('ambient.prefs.creditsErrors', 2)).toBe('سطرا أصول يحتاجان مراجعة قبل أن يشحنهما هذا البناء')
    expect(say('ambient.prefs.creditsErrors', 3)).toBe('3 أسطر أصول تحتاج مراجعة قبل أن يشحنها هذا البناء')
    expect(say('ambient.prefs.creditsErrors', 11)).toBe('11 سطرَ أصولٍ يحتاج مراجعة قبل أن يشحنه هذا البناء')
    expect(say('ambient.prefs.creditsErrors', 100)).toBe('100 سطر أصول يحتاج مراجعة قبل أن يشحنه هذا البناء')
    expect(say('ambient.presets.limit', 0)).toBe('يمكنك الاحتفاظ بما يصل إلى 0 إعداد')
    expect(say('ambient.presets.limit', 1)).toBe('يمكنك الاحتفاظ بما يصل إلى إعداد واحد')
    expect(say('ambient.presets.limit', 2)).toBe('يمكنك الاحتفاظ بما يصل إلى إعدادين')
    expect(say('ambient.presets.limit', 3)).toBe('يمكنك الاحتفاظ بما يصل إلى 3 إعدادات')
    expect(say('ambient.presets.limit', 11)).toBe('يمكنك الاحتفاظ بما يصل إلى 11 إعدادًا')
    expect(say('ambient.presets.limit', 100)).toBe('يمكنك الاحتفاظ بما يصل إلى 100 إعداد')
    expect(say('ambient.tasks.hidden', 0)).toBe('لا مهام أخرى في الانتظار')
    expect(say('ambient.tasks.hidden', 1)).toBe('مهمة أخرى واحدة في الانتظار')
    expect(say('ambient.tasks.hidden', 2)).toBe('مهمتان أخريان في الانتظار')
    expect(say('ambient.tasks.hidden', 3)).toBe('3 مهام أخرى في الانتظار')
    expect(say('ambient.tasks.hidden', 11)).toBe('11 مهمةً أخرى في الانتظار')
    expect(say('ambient.tasks.hidden', 100)).toBe('100 مهمة أخرى في الانتظار')
    expect(say('auditTrail.denials.banner', 0)).toBe('لم تُسجَّل مؤخرًا أي محاولة مرفوضة لاستخدام 7. تحقق ممن يطلب ذلك.')
    expect(say('auditTrail.denials.banner', 1)).toBe('سُجّلت مؤخرًا محاولة مرفوضة واحدة لاستخدام 7. تحقق ممن يطلب ذلك.')
    expect(say('auditTrail.denials.banner', 2)).toBe('سُجّلت مؤخرًا محاولتان مرفوضتان لاستخدام 7. تحقق ممن يطلب ذلك.')
    expect(say('auditTrail.denials.banner', 3)).toBe('سُجّلت مؤخرًا 3 محاولات مرفوضة لاستخدام 7. تحقق ممن يطلب ذلك.')
    expect(say('auditTrail.denials.banner', 11)).toBe('سُجّلت مؤخرًا 11 محاولةً مرفوضة لاستخدام 7. تحقق ممن يطلب ذلك.')
    expect(say('auditTrail.denials.banner', 100)).toBe('سُجّلت مؤخرًا 100 محاولة مرفوضة لاستخدام 7. تحقق ممن يطلب ذلك.')
    expect(say('auditTrail.integrity.ok', 0)).toBe('لم يُفحص أي حدث في 7. لم يظهر أي نقص أو تعديل.')
    expect(say('auditTrail.integrity.ok', 1)).toBe('فُحص حدث واحد في 7. لم يظهر أي نقص أو تعديل.')
    expect(say('auditTrail.integrity.ok', 2)).toBe('فُحص حدثان في 7. لم يظهر أي نقص أو تعديل.')
    expect(say('auditTrail.integrity.ok', 3)).toBe('فُحص 3 أحداث في 7. لم يظهر أي نقص أو تعديل.')
    expect(say('auditTrail.integrity.ok', 11)).toBe('فُحص 11 حدثًا في 7. لم يظهر أي نقص أو تعديل.')
    expect(say('auditTrail.integrity.ok', 100)).toBe('فُحص 100 حدث في 7. لم يظهر أي نقص أو تعديل.')
    expect(say('auditTrail.integrity.okCapped', 0)).toBe('لم يُفحص أي حدث في 7. لم يظهر أي نقص أو تعديل. لم تُفحص الأحداث الأقدم.')
    expect(say('auditTrail.integrity.okCapped', 1)).toBe('فُحص أحدث حدث في 7. لم يظهر أي نقص أو تعديل. لم تُفحص الأحداث الأقدم.')
    expect(say('auditTrail.integrity.okCapped', 2)).toBe('فُحص أحدث حدثين في 7. لم يظهر أي نقص أو تعديل. لم تُفحص الأحداث الأقدم.')
    expect(say('auditTrail.integrity.okCapped', 3)).toBe('فُحصت أحدث 3 أحداث في 7. لم يظهر أي نقص أو تعديل. لم تُفحص الأحداث الأقدم.')
    expect(say('auditTrail.integrity.okCapped', 11)).toBe('فُحصت أحدث 11 حدثًا في 7. لم يظهر أي نقص أو تعديل. لم تُفحص الأحداث الأقدم.')
    expect(say('auditTrail.integrity.okCapped', 100)).toBe('فُحصت أحدث 100 حدث في 7. لم يظهر أي نقص أو تعديل. لم تُفحص الأحداث الأقدم.')
    expect(say('destructive.bulk.overLimit', 0)).toBe('تم تحديد لا شيء. نفّذ ذلك في مجموعات من 7 أو أقل.')
    expect(say('destructive.bulk.overLimit', 1)).toBe('تم تحديد عنصر واحد. نفّذ ذلك في مجموعات من 7 أو أقل.')
    expect(say('destructive.bulk.overLimit', 2)).toBe('تم تحديد عنصرين. نفّذ ذلك في مجموعات من 7 أو أقل.')
    expect(say('destructive.bulk.overLimit', 3)).toBe('تم تحديد 3 عناصر. نفّذ ذلك في مجموعات من 7 أو أقل.')
    expect(say('destructive.bulk.overLimit', 11)).toBe('تم تحديد 11 عنصرًا. نفّذ ذلك في مجموعات من 7 أو أقل.')
    expect(say('destructive.bulk.overLimit', 100)).toBe('تم تحديد 100 عنصر. نفّذ ذلك في مجموعات من 7 أو أقل.')
    expect(say('permission.center.readiness.partial', 0)).toBe('لم يُمنح أي إذن')
    expect(say('permission.center.readiness.partial', 1)).toBe('مُنح 7 من إذن واحد')
    expect(say('permission.center.readiness.partial', 2)).toBe('مُنح 7 من إذنين')
    expect(say('permission.center.readiness.partial', 3)).toBe('مُنح 7 من 3 أذونات')
    expect(say('permission.center.readiness.partial', 11)).toBe('مُنح 7 من 11 إذنًا')
    expect(say('permission.center.readiness.partial', 100)).toBe('مُنح 7 من 100 إذن')
    expect(say('permission.center.readiness.pending', 0)).toBe('لم يُمنح أي إذن · 7 أذونات قيد الانتظار')
    expect(say('permission.center.readiness.pending', 1)).toBe('مُنح 7 من إذن واحد · 7 أذونات قيد الانتظار')
    expect(say('permission.center.readiness.pending', 2)).toBe('مُنح 7 من إذنين · 7 أذونات قيد الانتظار')
    expect(say('permission.center.readiness.pending', 3)).toBe('مُنح 7 من 3 أذونات · 7 أذونات قيد الانتظار')
    expect(say('permission.center.readiness.pending', 11)).toBe('مُنح 7 من 11 إذنًا · 7 أذونات قيد الانتظار')
    expect(say('permission.center.readiness.pending', 100)).toBe('مُنح 7 من 100 إذن · 7 أذونات قيد الانتظار')
    expect(say('permission.center.readiness.progress', 0)).toBe('لم يُمنح أي إذن')
    expect(say('permission.center.readiness.progress', 1)).toBe('مُنح 7 من إذن واحد')
    expect(say('permission.center.readiness.progress', 2)).toBe('مُنح 7 من إذنين')
    expect(say('permission.center.readiness.progress', 3)).toBe('مُنح 7 من 3 أذونات')
    expect(say('permission.center.readiness.progress', 11)).toBe('مُنح 7 من 11 إذنًا')
    expect(say('permission.center.readiness.progress', 100)).toBe('مُنح 7 من 100 إذن')
  })


  it('agrees the noun in the sync, collab, insights and settings-state lanes', () => {
    expect(say('a11y.panel.total', 0)).toBe('لا ملاحظات')
    expect(say('a11y.panel.total', 1)).toBe('ملاحظة واحدة')
    expect(say('a11y.panel.total', 2)).toBe('ملاحظتان')
    expect(say('a11y.panel.total', 3)).toBe('3 ملاحظات')
    expect(say('a11y.panel.total', 11)).toBe('11 ملاحظةً')
    expect(say('a11y.panel.total', 100)).toBe('100 ملاحظة')
    expect(say('a11y.summary.many', 0)).toBe('لم يتغيّر أي إعداد. يمكنك التراجع لثوانٍ.')
    expect(say('a11y.summary.many', 1)).toBe('تغيّر إعداد واحد. يمكنك التراجع لثوانٍ.')
    expect(say('a11y.summary.many', 2)).toBe('تغيّر إعدادان. يمكنك التراجع لثوانٍ.')
    expect(say('a11y.summary.many', 3)).toBe('تغيّرت 3 إعدادات. يمكنك التراجع لثوانٍ.')
    expect(say('a11y.summary.many', 11)).toBe('تغيّر 11 إعدادًا. يمكنك التراجع لثوانٍ.')
    expect(say('a11y.summary.many', 100)).toBe('تغيّر 100 إعداد. يمكنك التراجع لثوانٍ.')
    expect(say('comments.bulk.confirm', 0)).toBe('لا سلاسل لحلها')
    expect(say('comments.bulk.confirm', 1)).toBe('هل تريد حل سلسلة واحدة؟')
    expect(say('comments.bulk.confirm', 2)).toBe('هل تريد حل سلسلتين؟')
    expect(say('comments.bulk.confirm', 3)).toBe('هل تريد حل 3 سلاسل؟')
    expect(say('comments.bulk.confirm', 11)).toBe('هل تريد حل 11 سلسلةً؟')
    expect(say('comments.bulk.confirm', 100)).toBe('هل تريد حل 100 سلسلة؟')
    expect(say('comments.inbox.comments', 0)).toBe('لا تعليقات')
    expect(say('comments.inbox.comments', 1)).toBe('تعليق واحد')
    expect(say('comments.inbox.comments', 2)).toBe('تعليقان')
    expect(say('comments.inbox.comments', 3)).toBe('3 تعليقات')
    expect(say('comments.inbox.comments', 11)).toBe('11 تعليقًا')
    expect(say('comments.inbox.comments', 100)).toBe('100 تعليق')
    expect(say('comments.inbox.unread', 0)).toBe('لا تعليقات غير مقروءة')
    expect(say('comments.inbox.unread', 1)).toBe('تعليق واحد غير مقروء')
    expect(say('comments.inbox.unread', 2)).toBe('تعليقان غير مقروءان')
    expect(say('comments.inbox.unread', 3)).toBe('3 تعليقات غير مقروءة')
    expect(say('comments.inbox.unread', 11)).toBe('11 تعليقًا غير مقروء')
    expect(say('comments.inbox.unread', 100)).toBe('100 تعليق غير مقروء')
    expect(say('insights.health.more', 0)).toBe('لا مزيد غير معروض')
    expect(say('insights.health.more', 1)).toBe('ملاحظة أخرى غير معروضة')
    expect(say('insights.health.more', 2)).toBe('ملاحظتان أخريان غير معروضتان')
    expect(say('insights.health.more', 3)).toBe('3 ملاحظات أخرى غير معروضة')
    expect(say('insights.health.more', 11)).toBe('11 ملاحظةً أخرى غير معروضة')
    expect(say('insights.health.more', 100)).toBe('100 ملاحظة أخرى غير معروضة')
    expect(say('nearby.devices.lastResult', 0)).toBe('لا تغييرات في آخر مزامنة')
    expect(say('nearby.devices.lastResult', 1)).toBe('تغيير واحد في آخر مزامنة')
    expect(say('nearby.devices.lastResult', 2)).toBe('تغييران في آخر مزامنة')
    expect(say('nearby.devices.lastResult', 3)).toBe('3 تغييرات في آخر مزامنة')
    expect(say('nearby.devices.lastResult', 11)).toBe('11 تغييرًا في آخر مزامنة')
    expect(say('nearby.devices.lastResult', 100)).toBe('100 تغيير في آخر مزامنة')
    expect(say('nearby.history.done', 0)).toBe('لا تغييرات')
    expect(say('nearby.history.done', 1)).toBe('تغيير واحد')
    expect(say('nearby.history.done', 2)).toBe('تغييران')
    expect(say('nearby.history.done', 3)).toBe('3 تغييرات')
    expect(say('nearby.history.done', 11)).toBe('11 تغييرًا')
    expect(say('nearby.history.done', 100)).toBe('100 تغيير')
    expect(say('nearby.pair.mismatch', 0)).toBe('الرمز غير صحيح. لم تبقَ محاولات')
    expect(say('nearby.pair.mismatch', 1)).toBe('الرمز غير صحيح. بقيت محاولة واحدة')
    expect(say('nearby.pair.mismatch', 2)).toBe('الرمز غير صحيح. بقيت محاولتان')
    expect(say('nearby.pair.mismatch', 3)).toBe('الرمز غير صحيح. بقيت 3 محاولات')
    expect(say('nearby.pair.mismatch', 11)).toBe('الرمز غير صحيح. بقي 11 محاولةً')
    expect(say('nearby.pair.mismatch', 100)).toBe('الرمز غير صحيح. بقي 100 محاولة')
    expect(say('nearby.sync.resumed', 0)).toBe('أُكملت من حيث توقفت: لا أجزاء معاد استخدامها، 7 مضاف، 7 محدّث.')
    expect(say('nearby.sync.resumed', 1)).toBe('أُكملت من حيث توقفت: جزء واحد معاد استخدامه، 7 مضاف، 7 محدّث.')
    expect(say('nearby.sync.resumed', 2)).toBe('أُكملت من حيث توقفت: جزءان معاد استخدامهما، 7 مضاف، 7 محدّث.')
    expect(say('nearby.sync.resumed', 3)).toBe('أُكملت من حيث توقفت: 3 أجزاء معاد استخدامها، 7 مضاف، 7 محدّث.')
    expect(say('nearby.sync.resumed', 11)).toBe('أُكملت من حيث توقفت: 11 جزءًا معاد استخدامه، 7 مضاف، 7 محدّث.')
    expect(say('nearby.sync.resumed', 100)).toBe('أُكملت من حيث توقفت: 100 جزء معاد استخدامه، 7 مضاف، 7 محدّث.')
    expect(say('s39.pw.fail.min-length', 0)).toBe('استخدم 0 حرف على الأقل.')
    expect(say('s39.pw.fail.min-length', 1)).toBe('استخدم حرفًا واحدًا على الأقل.')
    expect(say('s39.pw.fail.min-length', 2)).toBe('استخدم حرفين على الأقل.')
    expect(say('s39.pw.fail.min-length', 3)).toBe('استخدم 3 أحرف على الأقل.')
    expect(say('s39.pw.fail.min-length', 11)).toBe('استخدم 11 حرفًا على الأقل.')
    expect(say('s39.pw.fail.min-length', 100)).toBe('استخدم 100 حرف على الأقل.')
  })


  it('agrees the noun in the platform, a11y, shelf and weekly lanes', () => {
    expect(say('l6y.shelf.deleteWarning', 0)).toBe('لا مستندات لإزالتها. تُحفظ 7 ملاحظات لمدة ٣٠ يومًا.')
    expect(say('l6y.shelf.deleteWarning', 1)).toBe('إزالة مستند واحد (7 بايت)؟ تُحفظ 7 ملاحظات لمدة ٣٠ يومًا.')
    expect(say('l6y.shelf.deleteWarning', 2)).toBe('إزالة مستندان (7 بايت)؟ تُحفظ 7 ملاحظات لمدة ٣٠ يومًا.')
    expect(say('l6y.shelf.deleteWarning', 3)).toBe('إزالة 3 مستندات (7 بايت)؟ تُحفظ 7 ملاحظات لمدة ٣٠ يومًا.')
    expect(say('l6y.shelf.deleteWarning', 11)).toBe('إزالة 11 مستندًا (7 بايت)؟ تُحفظ 7 ملاحظات لمدة ٣٠ يومًا.')
    expect(say('l6y.shelf.deleteWarning', 100)).toBe('إزالة 100 مستند (7 بايت)؟ تُحفظ 7 ملاحظات لمدة ٣٠ يومًا.')
    expect(say('l6y.shelf.duplicates', 0)).toBe('لا نسخ من الملف نفسه، و7 ملاحظات بينها.')
    expect(say('l6y.shelf.duplicates', 1)).toBe('نسخة واحدة من الملف نفسه، و7 ملاحظات بينها.')
    expect(say('l6y.shelf.duplicates', 2)).toBe('نسختان من الملف نفسه، و7 ملاحظات بينها.')
    expect(say('l6y.shelf.duplicates', 3)).toBe('3 نسخ من الملف نفسه، و7 ملاحظات بينها.')
    expect(say('l6y.shelf.duplicates', 11)).toBe('11 نسخةً من الملف نفسه، و7 ملاحظات بينها.')
    expect(say('l6y.shelf.duplicates', 100)).toBe('100 نسخة من الملف نفسه، و7 ملاحظات بينها.')
    expect(say('l6y.shelf.results', 0)).toBe('لا نتائج')
    expect(say('l6y.shelf.results', 1)).toBe('نتيجة واحدة')
    expect(say('l6y.shelf.results', 2)).toBe('نتيجتان')
    expect(say('l6y.shelf.results', 3)).toBe('3 نتائج')
    expect(say('l6y.shelf.results', 11)).toBe('11 نتيجةً')
    expect(say('l6y.shelf.results', 100)).toBe('100 نتيجة')
    expect(say('mtc.real.empty.body', 0)).toBe('راجع البطاقات وحدّد مدى تأكدك. عند 7 مراجعات مقيَّمة أو أكثر تعرض هذه اللوحة معايرتك. لم تُقيَّم أي مراجعة بعد.')
    expect(say('mtc.real.empty.body', 1)).toBe('راجع البطاقات وحدّد مدى تأكدك. عند 7 مراجعات مقيَّمة أو أكثر تعرض هذه اللوحة معايرتك. لديك مراجعة مقيَّمة واحدة.')
    expect(say('mtc.real.empty.body', 2)).toBe('راجع البطاقات وحدّد مدى تأكدك. عند 7 مراجعات مقيَّمة أو أكثر تعرض هذه اللوحة معايرتك. لديك مراجعتان مقيَّمتان.')
    expect(say('mtc.real.empty.body', 3)).toBe('راجع البطاقات وحدّد مدى تأكدك. عند 7 مراجعات مقيَّمة أو أكثر تعرض هذه اللوحة معايرتك. لديك 3 مراجعات مقيَّمة.')
    expect(say('mtc.real.empty.body', 11)).toBe('راجع البطاقات وحدّد مدى تأكدك. عند 7 مراجعات مقيَّمة أو أكثر تعرض هذه اللوحة معايرتك. لديك 11 مراجعةً مقيَّمة.')
    expect(say('mtc.real.empty.body', 100)).toBe('راجع البطاقات وحدّد مدى تأكدك. عند 7 مراجعات مقيَّمة أو أكثر تعرض هذه اللوحة معايرتك. لديك 100 مراجعة مقيَّمة.')
    expect(say('mtc.real.sample', 0)).toBe('عدد المراجعات المستخدمة: لا شيء')
    expect(say('mtc.real.sample', 1)).toBe('عدد المراجعات المستخدمة: واحدة')
    expect(say('mtc.real.sample', 2)).toBe('عدد المراجعات المستخدمة: اثنتان')
    expect(say('mtc.real.sample', 3)).toBe('عدد المراجعات المستخدمة: 3')
    expect(say('mtc.real.sample', 11)).toBe('عدد المراجعات المستخدمة: 11')
    expect(say('mtc.real.sample', 100)).toBe('عدد المراجعات المستخدمة: 100')
    expect(say('mtc.realData.sample', 0)).toBe('لم تُستخدم أي مراجعة بعد.')
    expect(say('mtc.realData.sample', 1)).toBe('بناءً على مراجعة واحدة.')
    expect(say('mtc.realData.sample', 2)).toBe('بناءً على مراجعتين.')
    expect(say('mtc.realData.sample', 3)).toBe('بناءً على 3 مراجعات.')
    expect(say('mtc.realData.sample', 11)).toBe('بناءً على 11 مراجعةً.')
    expect(say('mtc.realData.sample', 100)).toBe('بناءً على 100 مراجعة.')
    expect(say('note-graph.alt.hops', 0)).toBe('لا خطوات')
    expect(say('note-graph.alt.hops', 1)).toBe('خطوة واحدة')
    expect(say('note-graph.alt.hops', 2)).toBe('خطوتان')
    expect(say('note-graph.alt.hops', 3)).toBe('3 خطوات')
    expect(say('note-graph.alt.hops', 11)).toBe('11 خطوةً')
    expect(say('note-graph.alt.hops', 100)).toBe('100 خطوة')
    expect(say('note-graph.alt.reason.limit', 0)).toBe('لم يمر البحث بأي ملاحظة قبل أن يجيب. جرّب ملاحظتين أقرب إلى بعضهما.')
    expect(say('note-graph.alt.reason.limit', 1)).toBe('توقف البحث بعد ملاحظة واحدة قبل أن يجيب. جرّب ملاحظتين أقرب إلى بعضهما.')
    expect(say('note-graph.alt.reason.limit', 2)).toBe('توقف البحث بعد ملاحظتين قبل أن يجيب. جرّب ملاحظتين أقرب إلى بعضهما.')
    expect(say('note-graph.alt.reason.limit', 3)).toBe('توقف البحث بعد 3 ملاحظات قبل أن يجيب. جرّب ملاحظتين أقرب إلى بعضهما.')
    expect(say('note-graph.alt.reason.limit', 11)).toBe('توقف البحث بعد 11 ملاحظةً قبل أن يجيب. جرّب ملاحظتين أقرب إلى بعضهما.')
    expect(say('note-graph.alt.reason.limit', 100)).toBe('توقف البحث بعد 100 ملاحظة قبل أن يجيب. جرّب ملاحظتين أقرب إلى بعضهما.')
    expect(say('notifications.label.count', 0)).toBe('(لا شيء يحتاج انتباهك)')
    expect(say('notifications.label.count', 1)).toBe('(واحد يحتاج انتباهك)')
    expect(say('notifications.label.count', 2)).toBe('(اثنان يحتاجان انتباهك)')
    expect(say('notifications.label.count', 3)).toBe('(3 تحتاج انتباهك)')
    expect(say('notifications.label.count', 11)).toBe('(11 تحتاج انتباهك)')
    expect(say('notifications.label.count', 100)).toBe('(100 تحتاج انتباهك)')
    expect(say('notifications.streak.title', 0)).toBe('سلسلة 0 يوم معرّضة للانقطاع')
    expect(say('notifications.streak.title', 1)).toBe('سلسلة يوم واحد معرّضة للانقطاع')
    expect(say('notifications.streak.title', 2)).toBe('سلسلة يومين معرّضة للانقطاع')
    expect(say('notifications.streak.title', 3)).toBe('سلسلة 3 أيام معرّضة للانقطاع')
    expect(say('notifications.streak.title', 11)).toBe('سلسلة 11 يومًا معرّضة للانقطاع')
    expect(say('notifications.streak.title', 100)).toBe('سلسلة 100 يوم معرّضة للانقطاع')
    expect(say('platform.device.find.count', 0)).toBe('لا نتائج')
    expect(say('platform.device.find.count', 1)).toBe('نتيجة واحدة')
    expect(say('platform.device.find.count', 2)).toBe('نتيجتان')
    expect(say('platform.device.find.count', 3)).toBe('3 نتائج')
    expect(say('platform.device.find.count', 11)).toBe('11 نتيجةً')
    expect(say('platform.device.find.count', 100)).toBe('100 نتيجة')
    expect(say('platform.device.section.rows', 0)).toBe('لا قواعد')
    expect(say('platform.device.section.rows', 1)).toBe('قاعدة واحدة')
    expect(say('platform.device.section.rows', 2)).toBe('قاعدتان')
    expect(say('platform.device.section.rows', 3)).toBe('3 قواعد')
    expect(say('platform.device.section.rows', 11)).toBe('11 قاعدةً')
    expect(say('platform.device.section.rows', 100)).toBe('100 قاعدة')
    expect(say('platform.intake.resume.body', 0)).toBe('لا ملفات في الانتظار. لن يُستورد المنتهي منها مرة أخرى.')
    expect(say('platform.intake.resume.body', 1)).toBe('ما زال 7 من ملف واحد ينتظر. لن يُستورد المنتهي منها مرة أخرى.')
    expect(say('platform.intake.resume.body', 2)).toBe('ما زال 7 من ملفين ينتظران. لن يُستورد المنتهي منها مرة أخرى.')
    expect(say('platform.intake.resume.body', 3)).toBe('ما زال 7 من 3 ملفات ينتظر. لن يُستورد المنتهي منها مرة أخرى.')
    expect(say('platform.intake.resume.body', 11)).toBe('ما زال 7 من 11 ملفًا ينتظر. لن يُستورد المنتهي منها مرة أخرى.')
    expect(say('platform.intake.resume.body', 100)).toBe('ما زال 7 من 100 ملف ينتظر. لن يُستورد المنتهي منها مرة أخرى.')
    expect(say('s4l.weekly.dueTip', 0)).toBe('7: لا بطاقات مستحقة')
    expect(say('s4l.weekly.dueTip', 1)).toBe('7: بطاقة واحدة مستحقة')
    expect(say('s4l.weekly.dueTip', 2)).toBe('7: بطاقتان مستحقتان')
    expect(say('s4l.weekly.dueTip', 3)).toBe('7: 3 بطاقات مستحقة')
    expect(say('s4l.weekly.dueTip', 11)).toBe('7: 11 بطاقةً مستحقة')
    expect(say('s4l.weekly.dueTip', 100)).toBe('7: 100 بطاقة مستحقة')
    expect(say('s4l.weekly.mature', 0)).toBe('لا مراجعات لبطاقات راسخة · الهدف 90٪')
    expect(say('s4l.weekly.mature', 1)).toBe('مراجعة واحدة لبطاقات راسخة · الهدف 90٪')
    expect(say('s4l.weekly.mature', 2)).toBe('مراجعتان لبطاقات راسخة · الهدف 90٪')
    expect(say('s4l.weekly.mature', 3)).toBe('3 مراجعات لبطاقات راسخة · الهدف 90٪')
    expect(say('s4l.weekly.mature', 11)).toBe('11 مراجعةً لبطاقات راسخة · الهدف 90٪')
    expect(say('s4l.weekly.mature', 100)).toBe('100 مراجعة لبطاقات راسخة · الهدف 90٪')
    expect(say('s4l.weekly.passed', 0)).toBe('لا إجابات صحيحة')
    expect(say('s4l.weekly.passed', 1)).toBe('إجابة واحدة صحيحة')
    expect(say('s4l.weekly.passed', 2)).toBe('إجابتان صحيحتان')
    expect(say('s4l.weekly.passed', 3)).toBe('3 إجابات صحيحة')
    expect(say('s4l.weekly.passed', 11)).toBe('11 إجابةً صحيحة')
    expect(say('s4l.weekly.passed', 100)).toBe('100 إجابة صحيحة')
    expect(say('t5.edges.fact.rows', 0)).toBe('لا قواعد')
    expect(say('t5.edges.fact.rows', 1)).toBe('قاعدة واحدة')
    expect(say('t5.edges.fact.rows', 2)).toBe('قاعدتان')
    expect(say('t5.edges.fact.rows', 3)).toBe('3 قواعد')
    expect(say('t5.edges.fact.rows', 11)).toBe('11 قاعدةً')
    expect(say('t5.edges.fact.rows', 100)).toBe('100 قاعدة')
    expect(say('t5.edges.find.count', 0)).toBe('لا صفوف تطابق')
    expect(say('t5.edges.find.count', 1)).toBe('صف واحد يطابق')
    expect(say('t5.edges.find.count', 2)).toBe('صفان يطابقان')
    expect(say('t5.edges.find.count', 3)).toBe('3 صفوف تطابق')
    expect(say('t5.edges.find.count', 11)).toBe('11 صفًا يطابق')
    expect(say('t5.edges.find.count', 100)).toBe('100 صف يطابق')
    expect(say('t5.edges.find.idle', 0)).toBe('لا صفوف في التقرير')
    expect(say('t5.edges.find.idle', 1)).toBe('صف واحد في التقرير')
    expect(say('t5.edges.find.idle', 2)).toBe('صفان في التقرير')
    expect(say('t5.edges.find.idle', 3)).toBe('3 صفوف في التقرير')
    expect(say('t5.edges.find.idle', 11)).toBe('11 صفًا في التقرير')
    expect(say('t5.edges.find.idle', 100)).toBe('100 صف في التقرير')
  })


  it('agrees the noun in the study, capture and resurface lanes', () => {
    expect(say('l6m.compare.count', 0)).toBe('لا تغييرات، عند 7')
    expect(say('l6m.compare.count', 1)).toBe('تغيير واحد، عند 7')
    expect(say('l6m.compare.count', 2)).toBe('تغييران، عند 7')
    expect(say('l6m.compare.count', 3)).toBe('3 تغييرات، عند 7')
    expect(say('l6m.compare.count', 11)).toBe('11 تغييرًا، عند 7')
    expect(say('l6m.compare.count', 100)).toBe('100 تغيير، عند 7')
    expect(say('l6m.copy.copied', 0)).toBe('لا اقتباسات في المسودة')
    expect(say('l6m.copy.copied', 1)).toBe('اقتباس واحد في المسودة')
    expect(say('l6m.copy.copied', 2)).toBe('اقتباسان في المسودة')
    expect(say('l6m.copy.copied', 3)).toBe('3 اقتباسات في المسودة')
    expect(say('l6m.copy.copied', 11)).toBe('11 اقتباسًا في المسودة')
    expect(say('l6m.copy.copied', 100)).toBe('100 اقتباس في المسودة')
    expect(say('l6x.ahead.tooMany', 0)).toBe('هذه الأيام لا تحمل أي بطاقة. ضيّق عدد الأيام للبدء.')
    expect(say('l6x.ahead.tooMany', 1)).toBe('هذه الأيام تحمل بطاقة واحدة، أكثر من جلسة واحدة. ضيّق عدد الأيام للبدء.')
    expect(say('l6x.ahead.tooMany', 2)).toBe('هذه الأيام تحمل بطاقتين، أكثر من جلسة واحدة. ضيّق عدد الأيام للبدء.')
    expect(say('l6x.ahead.tooMany', 3)).toBe('هذه الأيام تحمل 3 بطاقات، أكثر من جلسة واحدة. ضيّق عدد الأيام للبدء.')
    expect(say('l6x.ahead.tooMany', 11)).toBe('هذه الأيام تحمل 11 بطاقةً، أكثر من جلسة واحدة. ضيّق عدد الأيام للبدء.')
    expect(say('l6x.ahead.tooMany', 100)).toBe('هذه الأيام تحمل 100 بطاقة، أكثر من جلسة واحدة. ضيّق عدد الأيام للبدء.')
    expect(say('l6x.excerpts.counts', 0)).toBe('لا اقتباسات')
    expect(say('l6x.excerpts.counts', 1)).toBe('اقتباس واحد')
    expect(say('l6x.excerpts.counts', 2)).toBe('اقتباسان')
    expect(say('l6x.excerpts.counts', 3)).toBe('3 اقتباسات')
    expect(say('l6x.excerpts.counts', 11)).toBe('11 اقتباسًا')
    expect(say('l6x.excerpts.counts', 100)).toBe('100 اقتباس')
    expect(say('l7a.prompts.review', 0)).toBe('لا عناصر جاهزة للمراجعة.')
    expect(say('l7a.prompts.review', 1)).toBe('عنصر واحد جاهز للمراجعة.')
    expect(say('l7a.prompts.review', 2)).toBe('عنصران جاهزان للمراجعة.')
    expect(say('l7a.prompts.review', 3)).toBe('3 عناصر جاهزة للمراجعة.')
    expect(say('l7a.prompts.review', 11)).toBe('11 عنصرًا جاهزًا للمراجعة.')
    expect(say('l7a.prompts.review', 100)).toBe('100 عنصر جاهز للمراجعة.')
    expect(say('l7a.prompts.tidy', 0)).toBe('لا تظليلات قصيرة متجاورة.')
    expect(say('l7a.prompts.tidy', 1)).toBe('تظليل قصير واحد. أدمجه؟')
    expect(say('l7a.prompts.tidy', 2)).toBe('تظليلان قصيران متجاوران. أدمجهما؟')
    expect(say('l7a.prompts.tidy', 3)).toBe('3 تظليلات قصيرة متجاورة. أدمجها؟')
    expect(say('l7a.prompts.tidy', 11)).toBe('11 تظليلًا قصيرًا متجاورًا. أدمجها؟')
    expect(say('l7a.prompts.tidy', 100)).toBe('100 تظليل قصير متجاور. أدمجها؟')
    expect(say('l7d.resurface.clozeCount', 0)).toBe('لا بطاقات جاهزة، و7 مستبعدة لأن الإجابة لم تكن في النص')
    expect(say('l7d.resurface.clozeCount', 1)).toBe('بطاقة واحدة جاهزة، و7 مستبعدة لأن الإجابة لم تكن في النص')
    expect(say('l7d.resurface.clozeCount', 2)).toBe('بطاقتان جاهزتان، و7 مستبعدة لأن الإجابة لم تكن في النص')
    expect(say('l7d.resurface.clozeCount', 3)).toBe('3 بطاقات جاهزة، و7 مستبعدة لأن الإجابة لم تكن في النص')
    expect(say('l7d.resurface.clozeCount', 11)).toBe('11 بطاقةً جاهزة، و7 مستبعدة لأن الإجابة لم تكن في النص')
    expect(say('l7d.resurface.clozeCount', 100)).toBe('100 بطاقة جاهزة، و7 مستبعدة لأن الإجابة لم تكن في النص')
    expect(say('l7d.resurface.suggestCount', 0)).toBe('لا مقترحات')
    expect(say('l7d.resurface.suggestCount', 1)).toBe('مقترح واحد')
    expect(say('l7d.resurface.suggestCount', 2)).toBe('مقترحان')
    expect(say('l7d.resurface.suggestCount', 3)).toBe('3 مقترحات')
    expect(say('l7d.resurface.suggestCount', 11)).toBe('11 مقترحًا')
    expect(say('l7d.resurface.suggestCount', 100)).toBe('100 مقترح')
    expect(say('placementCheck.meta', 0)).toBe('لا أسئلة، نحو 7 دقائق')
    expect(say('placementCheck.meta', 1)).toBe('سؤال واحد، نحو 7 دقائق')
    expect(say('placementCheck.meta', 2)).toBe('سؤالان، نحو 7 دقائق')
    expect(say('placementCheck.meta', 3)).toBe('3 أسئلة، نحو 7 دقائق')
    expect(say('placementCheck.meta', 11)).toBe('11 سؤالًا، نحو 7 دقائق')
    expect(say('placementCheck.meta', 100)).toBe('100 سؤال، نحو 7 دقائق')
    expect(say('placementCheck.result.count', 0)).toBe('لم يُجب عن أي سؤال.')
    expect(say('placementCheck.result.count', 1)).toBe('7 من سؤال واحد صحيح.')
    expect(say('placementCheck.result.count', 2)).toBe('7 من سؤالين صحيحين.')
    expect(say('placementCheck.result.count', 3)).toBe('7 من 3 أسئلة صحيحة.')
    expect(say('placementCheck.result.count', 11)).toBe('7 من 11 سؤالًا صحيحًا.')
    expect(say('placementCheck.result.count', 100)).toBe('7 من 100 سؤال صحيح.')
    expect(say('resurface.suggest.label', 0)).toBe('7: لا شيء')
    expect(say('resurface.suggest.label', 1)).toBe('7: واحد')
    expect(say('resurface.suggest.label', 2)).toBe('7: اثنان')
    expect(say('resurface.suggest.label', 3)).toBe('7: 3')
    expect(say('resurface.suggest.label', 11)).toBe('7: 11')
    expect(say('resurface.suggest.label', 100)).toBe('7: 100')
    expect(say('resurface.suggest.ticked', 0)).toBe('لا شيء محدّد')
    expect(say('resurface.suggest.ticked', 1)).toBe('واحد محدّد')
    expect(say('resurface.suggest.ticked', 2)).toBe('اثنان محدّدان')
    expect(say('resurface.suggest.ticked', 3)).toBe('3 محدّد')
    expect(say('resurface.suggest.ticked', 11)).toBe('11 محدّدًا')
    expect(say('resurface.suggest.ticked', 100)).toBe('100 محدّد')
    expect(say('s5ink.ink.heavy', 0)).toBe('لا تحتوي الصفحة على أي خط. يُعرض الحبر هنا كصورة لتبقى الصفحة سريعة.')
    expect(say('s5ink.ink.heavy', 1)).toBe('تحتوي الصفحة على خط واحد. يُعرض الحبر هنا كصورة لتبقى الصفحة سريعة.')
    expect(say('s5ink.ink.heavy', 2)).toBe('تحتوي الصفحة على خطين. يُعرض الحبر هنا كصورة لتبقى الصفحة سريعة.')
    expect(say('s5ink.ink.heavy', 3)).toBe('تحتوي الصفحة على 3 خطوط. يُعرض الحبر هنا كصورة لتبقى الصفحة سريعة.')
    expect(say('s5ink.ink.heavy', 11)).toBe('تحتوي الصفحة على 11 خطًا. يُعرض الحبر هنا كصورة لتبقى الصفحة سريعة.')
    expect(say('s5ink.ink.heavy', 100)).toBe('تحتوي الصفحة على 100 خط. يُعرض الحبر هنا كصورة لتبقى الصفحة سريعة.')
  })


  it('agrees the noun in the pages, sharing and workflow lanes', () => {
    expect(say('about.assets.count', 0)).toBe('الملفات المنسوبة: لا شيء')
    expect(say('about.assets.count', 1)).toBe('الملفات المنسوبة: واحد')
    expect(say('about.assets.count', 2)).toBe('الملفات المنسوبة: اثنان')
    expect(say('about.assets.count', 3)).toBe('الملفات المنسوبة: 3')
    expect(say('about.assets.count', 11)).toBe('الملفات المنسوبة: 11')
    expect(say('about.assets.count', 100)).toBe('الملفات المنسوبة: 100')
    expect(say('about.assets.folder', 0)).toBe('عدد الملفات في هذا المجلد: لا شيء')
    expect(say('about.assets.folder', 1)).toBe('عدد الملفات في هذا المجلد: واحد')
    expect(say('about.assets.folder', 2)).toBe('عدد الملفات في هذا المجلد: اثنان')
    expect(say('about.assets.folder', 3)).toBe('عدد الملفات في هذا المجلد: 3')
    expect(say('about.assets.folder', 11)).toBe('عدد الملفات في هذا المجلد: 11')
    expect(say('about.assets.folder', 100)).toBe('عدد الملفات في هذا المجلد: 100')
    expect(say('about.notices.intro', 0)).toBe('حزم تطلب رخصتها منا شيئًا، مثل الإبقاء على إشعار أو السماح باستبدال مكتبة. أما الباقي فرخصه متساهلة ولا يُذكر كل منها على حدة. تمت المطابقة مع ملف القفل: لا حزم.')
    expect(say('about.notices.intro', 1)).toBe('حزم تطلب رخصتها منا شيئًا، مثل الإبقاء على إشعار أو السماح باستبدال مكتبة. أما الباقي فرخصه متساهلة ولا يُذكر كل منها على حدة. تمت المطابقة مع ملف القفل: حزمة واحدة.')
    expect(say('about.notices.intro', 2)).toBe('حزم تطلب رخصتها منا شيئًا، مثل الإبقاء على إشعار أو السماح باستبدال مكتبة. أما الباقي فرخصه متساهلة ولا يُذكر كل منها على حدة. تمت المطابقة مع ملف القفل: حزمتان.')
    expect(say('about.notices.intro', 3)).toBe('حزم تطلب رخصتها منا شيئًا، مثل الإبقاء على إشعار أو السماح باستبدال مكتبة. أما الباقي فرخصه متساهلة ولا يُذكر كل منها على حدة. تمت المطابقة مع ملف القفل: 3 حزم.')
    expect(say('about.notices.intro', 11)).toBe('حزم تطلب رخصتها منا شيئًا، مثل الإبقاء على إشعار أو السماح باستبدال مكتبة. أما الباقي فرخصه متساهلة ولا يُذكر كل منها على حدة. تمت المطابقة مع ملف القفل: 11 حزمةً.')
    expect(say('about.notices.intro', 100)).toBe('حزم تطلب رخصتها منا شيئًا، مثل الإبقاء على إشعار أو السماح باستبدال مكتبة. أما الباقي فرخصه متساهلة ولا يُذكر كل منها على حدة. تمت المطابقة مع ملف القفل: 100 حزمة.')
    expect(say('c8.rp.done', 0)).toBe('لم تُستعد أي صفحة.')
    expect(say('c8.rp.done', 1)).toBe('استُعيدت صفحة واحدة.')
    expect(say('c8.rp.done', 2)).toBe('استُعيدت صفحتان.')
    expect(say('c8.rp.done', 3)).toBe('استُعيدت 3 صفحات.')
    expect(say('c8.rp.done', 11)).toBe('استُعيدت 11 صفحةً.')
    expect(say('c8.rp.done', 100)).toBe('استُعيدت 100 صفحة.')
    expect(say('c8.rp.keep', 0)).toBe('يحتفظ بآخر 0 نقطة.')
    expect(say('c8.rp.keep', 1)).toBe('يحتفظ بآخر نقطة واحدة.')
    expect(say('c8.rp.keep', 2)).toBe('يحتفظ بآخر نقطتين.')
    expect(say('c8.rp.keep', 3)).toBe('يحتفظ بآخر 3 نقاط.')
    expect(say('c8.rp.keep', 11)).toBe('يحتفظ بآخر 11 نقطةً.')
    expect(say('c8.rp.keep', 100)).toBe('يحتفظ بآخر 100 نقطة.')
    expect(say('c8.st.bound', 0)).toBe('تتوقف القائمة عند 0 عنصر، والباقي محسوب في الإجماليات.')
    expect(say('c8.st.bound', 1)).toBe('تتوقف القائمة عند عنصر واحد، والباقي محسوب في الإجماليات.')
    expect(say('c8.st.bound', 2)).toBe('تتوقف القائمة عند عنصرين، والباقي محسوب في الإجماليات.')
    expect(say('c8.st.bound', 3)).toBe('تتوقف القائمة عند 3 عناصر، والباقي محسوب في الإجماليات.')
    expect(say('c8.st.bound', 11)).toBe('تتوقف القائمة عند 11 عنصرًا، والباقي محسوب في الإجماليات.')
    expect(say('c8.st.bound', 100)).toBe('تتوقف القائمة عند 100 عنصر، والباقي محسوب في الإجماليات.')
    expect(say('graph.local.filter.matchCount', 0)).toBe('لا ملاحظات مطابقة')
    expect(say('graph.local.filter.matchCount', 1)).toBe('7 من ملاحظة واحدة مطابقة')
    expect(say('graph.local.filter.matchCount', 2)).toBe('7 من ملاحظتين مطابقتين')
    expect(say('graph.local.filter.matchCount', 3)).toBe('7 من 3 ملاحظات مطابقة')
    expect(say('graph.local.filter.matchCount', 11)).toBe('7 من 11 ملاحظةً مطابقة')
    expect(say('graph.local.filter.matchCount', 100)).toBe('7 من 100 ملاحظة مطابقة')
    expect(say('graph.local.filtered-count', 0)).toBe('لا ملاحظات باهتة')
    expect(say('graph.local.filtered-count', 1)).toBe('1 من ملاحظة واحدة باهتة')
    expect(say('graph.local.filtered-count', 2)).toBe('2 من ملاحظتين باهتتين')
    expect(say('graph.local.filtered-count', 3)).toBe('3 من 3 ملاحظات باهتة')
    expect(say('graph.local.filtered-count', 11)).toBe('11 من 11 ملاحظةً باهتة')
    expect(say('graph.local.filtered-count', 100)).toBe('100 من 100 ملاحظة باهتة')
    expect(say('report.pair', 0)).toBe('7 و7 لا جيران مشتركون بينهما')
    expect(say('report.pair', 1)).toBe('7 و7 يشتركان في جار واحد')
    expect(say('report.pair', 2)).toBe('7 و7 يشتركان في جارين')
    expect(say('report.pair', 3)).toBe('7 و7 يشتركان في 3 جيران')
    expect(say('report.pair', 11)).toBe('7 و7 يشتركان في 11 جارًا')
    expect(say('report.pair', 100)).toBe('7 و7 يشتركان في 100 جار')
    expect(say('share.inheritance.restore.confirm', 0)).toBe('هل تريد استعادة الوراثة دون تغيير أي صف؟')
    expect(say('share.inheritance.restore.confirm', 1)).toBe('هل تريد استعادة الوراثة وتغيير صف واحد؟')
    expect(say('share.inheritance.restore.confirm', 2)).toBe('هل تريد استعادة الوراثة وتغيير صفين؟')
    expect(say('share.inheritance.restore.confirm', 3)).toBe('هل تريد استعادة الوراثة وتغيير 3 صفوف؟')
    expect(say('share.inheritance.restore.confirm', 11)).toBe('هل تريد استعادة الوراثة وتغيير 11 صفًا؟')
    expect(say('share.inheritance.restore.confirm', 100)).toBe('هل تريد استعادة الوراثة وتغيير 100 صف؟')
    expect(say('sync.clear-warning', 0)).toBe('مسح بيانات الموقع الآن لا يفقد أي تعديل لم يُرسل.')
    expect(say('sync.clear-warning', 1)).toBe('مسح بيانات الموقع الآن يفقد تعديلًا واحدًا لم يُرسل.')
    expect(say('sync.clear-warning', 2)).toBe('مسح بيانات الموقع الآن يفقد تعديلين لم يُرسلا.')
    expect(say('sync.clear-warning', 3)).toBe('مسح بيانات الموقع الآن يفقد 3 تعديلات لم تُرسل.')
    expect(say('sync.clear-warning', 11)).toBe('مسح بيانات الموقع الآن يفقد 11 تعديلًا لم يُرسل.')
    expect(say('sync.clear-warning', 100)).toBe('مسح بيانات الموقع الآن يفقد 100 تعديل لم يُرسل.')
    expect(say('sync.pending', 0)).toBe('لا شيء في انتظار المزامنة')
    expect(say('sync.pending', 1)).toBe('واحد في انتظار المزامنة')
    expect(say('sync.pending', 2)).toBe('اثنان في انتظار المزامنة')
    expect(say('sync.pending', 3)).toBe('3 في انتظار المزامنة')
    expect(say('sync.pending', 11)).toBe('11 في انتظار المزامنة')
    expect(say('sync.pending', 100)).toBe('100 في انتظار المزامنة')
    expect(say('synthesis.count', 0)).toBe('لا أزواج تشترك في جيران دون رابط')
    expect(say('synthesis.count', 1)).toBe('زوج واحد يشترك في جيران دون رابط')
    expect(say('synthesis.count', 2)).toBe('زوجان يشتركان في جيران دون رابط')
    expect(say('synthesis.count', 3)).toBe('3 أزواج تشترك في جيران دون رابط')
    expect(say('synthesis.count', 11)).toBe('11 زوجًا يشترك في جيران دون رابط')
    expect(say('synthesis.count', 100)).toBe('100 زوج يشترك في جيران دون رابط')
    expect(say('synthesis.pair', 0)).toBe('7 و7 لا صفحات مشتركة بينهما')
    expect(say('synthesis.pair', 1)).toBe('7 و7 يشتركان في صفحة واحدة')
    expect(say('synthesis.pair', 2)).toBe('7 و7 يشتركان في صفحتين')
    expect(say('synthesis.pair', 3)).toBe('7 و7 يشتركان في 3 صفحات')
    expect(say('synthesis.pair', 11)).toBe('7 و7 يشتركان في 11 صفحةً')
    expect(say('synthesis.pair', 100)).toBe('7 و7 يشتركان في 100 صفحة')
    expect(say('tags.count', 0)).toBe('لا استخدامات')
    expect(say('tags.count', 1)).toBe('استخدام واحد')
    expect(say('tags.count', 2)).toBe('استخدامان')
    expect(say('tags.count', 3)).toBe('3 استخدامات')
    expect(say('tags.count', 11)).toBe('11 استخدامًا')
    expect(say('tags.count', 100)).toBe('100 استخدام')
    expect(say('tags.view.total', 0)).toBe('لا استخدامات')
    expect(say('tags.view.total', 1)).toBe('استخدام واحد')
    expect(say('tags.view.total', 2)).toBe('استخدامان')
    expect(say('tags.view.total', 3)).toBe('3 استخدامات')
    expect(say('tags.view.total', 11)).toBe('11 استخدامًا')
    expect(say('tags.view.total', 100)).toBe('100 استخدام')
    expect(say('workflow.freshness.days', 0)).toBe('0 يوم')
    expect(say('workflow.freshness.days', 1)).toBe('يوم واحد')
    expect(say('workflow.freshness.days', 2)).toBe('يومين')
    expect(say('workflow.freshness.days', 3)).toBe('3 أيام')
    expect(say('workflow.freshness.days', 11)).toBe('11 يومًا')
    expect(say('workflow.freshness.days', 100)).toBe('100 يوم')
    expect(say('workflow.freshness.outdated', 0)).toBe('تجاوزت موعد مراجعتها بـ 0 يوم')
    expect(say('workflow.freshness.outdated', 1)).toBe('تجاوزت موعد مراجعتها بـ يوم واحد')
    expect(say('workflow.freshness.outdated', 2)).toBe('تجاوزت موعد مراجعتها بـ يومين')
    expect(say('workflow.freshness.outdated', 3)).toBe('تجاوزت موعد مراجعتها بـ 3 أيام')
    expect(say('workflow.freshness.outdated', 11)).toBe('تجاوزت موعد مراجعتها بـ 11 يومًا')
    expect(say('workflow.freshness.outdated', 100)).toBe('تجاوزت موعد مراجعتها بـ 100 يوم')
    expect(say('workflow.review.overdue', 0)).toBe('متأخرة 0 يوم')
    expect(say('workflow.review.overdue', 1)).toBe('متأخرة يوم واحد')
    expect(say('workflow.review.overdue', 2)).toBe('متأخرة يومين')
    expect(say('workflow.review.overdue', 3)).toBe('متأخرة 3 أيام')
    expect(say('workflow.review.overdue', 11)).toBe('متأخرة 11 يومًا')
    expect(say('workflow.review.overdue', 100)).toBe('متأخرة 100 يوم')
  })


  it('agrees the noun in the offline, editor and long-tail lanes', () => {
    expect(say('a14.hand.error.more', 0)).toBe('مفيش مشاكل تانية مش معروضة.')
    expect(say('a14.hand.error.more', 1)).toBe('فيه مشكلة واحدة تانية مش معروضة.')
    expect(say('a14.hand.error.more', 2)).toBe('فيه مشكلتين تانيتين مش معروضتين.')
    expect(say('a14.hand.error.more', 3)).toBe('فيه 3 مشاكل تانية مش معروضة.')
    expect(say('a14.hand.error.more', 11)).toBe('فيه 11 مشكلة تانية مش معروضة.')
    expect(say('a14.hand.error.more', 100)).toBe('فيه 100 مشكلة تانية مش معروضة.')
    expect(say('a16.offline.downloads.total', 0)).toBe('لا عناصر على هذا الجهاز')
    expect(say('a16.offline.downloads.total', 1)).toBe('عنصر واحد على هذا الجهاز')
    expect(say('a16.offline.downloads.total', 2)).toBe('عنصران على هذا الجهاز')
    expect(say('a16.offline.downloads.total', 3)).toBe('3 عناصر على هذا الجهاز')
    expect(say('a16.offline.downloads.total', 11)).toBe('11 عنصرًا على هذا الجهاز')
    expect(say('a16.offline.downloads.total', 100)).toBe('100 عنصر على هذا الجهاز')
    expect(say('a16.offline.errors.manyWaiting', 0)).toBe('لا تغييرات بانتظار الإرسال')
    expect(say('a16.offline.errors.manyWaiting', 1)).toBe('تغيير واحد بانتظار الإرسال')
    expect(say('a16.offline.errors.manyWaiting', 2)).toBe('تغييران بانتظار الإرسال')
    expect(say('a16.offline.errors.manyWaiting', 3)).toBe('3 تغييرات بانتظار الإرسال')
    expect(say('a16.offline.errors.manyWaiting', 11)).toBe('11 تغييرًا بانتظار الإرسال')
    expect(say('a16.offline.errors.manyWaiting', 100)).toBe('100 تغيير بانتظار الإرسال')
    expect(say('access.overview.row.items', 0)).toBe('لا عناصر يمكنك قراءتها')
    expect(say('access.overview.row.items', 1)).toBe('عنصر واحد يمكنك قراءته')
    expect(say('access.overview.row.items', 2)).toBe('عنصران يمكنك قراءتهما')
    expect(say('access.overview.row.items', 3)).toBe('3 عناصر يمكنك قراءتها')
    expect(say('access.overview.row.items', 11)).toBe('11 عنصرًا يمكنك قراءته')
    expect(say('access.overview.row.items', 100)).toBe('100 عنصر يمكنك قراءته')
    expect(say('admin.sessions.ended', 0)).toBe('لم تُنهَ أي جلسة لـ 7.')
    expect(say('admin.sessions.ended', 1)).toBe('تم إنهاء جلسة واحدة لـ 7.')
    expect(say('admin.sessions.ended', 2)).toBe('تم إنهاء جلستين لـ 7.')
    expect(say('admin.sessions.ended', 3)).toBe('تم إنهاء 3 جلسات لـ 7.')
    expect(say('admin.sessions.ended', 11)).toBe('تم إنهاء 11 جلسةً لـ 7.')
    expect(say('admin.sessions.ended', 100)).toBe('تم إنهاء 100 جلسة لـ 7.')
    expect(say('automation.usage.enableRefused', 0)).toBe('لا شيء من 7 أتمتات مفعّلة. أطفئ واحدة لتفعيل هذه.')
    expect(say('automation.usage.enableRefused', 1)).toBe('واحدة من 7 أتمتات مفعّلة. أطفئ واحدة لتفعيل هذه.')
    expect(say('automation.usage.enableRefused', 2)).toBe('اثنتان من 7 أتمتات مفعّلة. أطفئ واحدة لتفعيل هذه.')
    expect(say('automation.usage.enableRefused', 3)).toBe('3 من 7 أتمتات مفعّلة. أطفئ واحدة لتفعيل هذه.')
    expect(say('automation.usage.enableRefused', 11)).toBe('11 من 7 أتمتات مفعّلة. أطفئ واحدة لتفعيل هذه.')
    expect(say('automation.usage.enableRefused', 100)).toBe('100 من 7 أتمتات مفعّلة. أطفئ واحدة لتفعيل هذه.')
    expect(say('automation.usage.enabledCount', 0)).toBe('لا شيء من 7 أتمتات مفعّلة.')
    expect(say('automation.usage.enabledCount', 1)).toBe('واحدة من 7 أتمتات مفعّلة.')
    expect(say('automation.usage.enabledCount', 2)).toBe('اثنتان من 7 أتمتات مفعّلة.')
    expect(say('automation.usage.enabledCount', 3)).toBe('3 من 7 أتمتات مفعّلة.')
    expect(say('automation.usage.enabledCount', 11)).toBe('11 من 7 أتمتات مفعّلة.')
    expect(say('automation.usage.enabledCount', 100)).toBe('100 من 7 أتمتات مفعّلة.')
    expect(say('c4.scene.extend.max', 0)).toBe('تقبل الجلسة 0 تمديد على الأكثر، و7 دقائق في المجموع.')
    expect(say('c4.scene.extend.max', 1)).toBe('تقبل الجلسة تمديد واحد على الأكثر، و7 دقائق في المجموع.')
    expect(say('c4.scene.extend.max', 2)).toBe('تقبل الجلسة تمديدين على الأكثر، و7 دقائق في المجموع.')
    expect(say('c4.scene.extend.max', 3)).toBe('تقبل الجلسة 3 تمديدات على الأكثر، و7 دقائق في المجموع.')
    expect(say('c4.scene.extend.max', 11)).toBe('تقبل الجلسة 11 تمديدًا على الأكثر، و7 دقائق في المجموع.')
    expect(say('c4.scene.extend.max', 100)).toBe('تقبل الجلسة 100 تمديد على الأكثر، و7 دقائق في المجموع.')
    expect(say('c4b.long.overtimeValue', 0)).toBe('0 دقيقة بعد النهاية المخطّطة')
    expect(say('c4b.long.overtimeValue', 1)).toBe('دقيقة واحدة بعد النهاية المخطّطة')
    expect(say('c4b.long.overtimeValue', 2)).toBe('دقيقتين بعد النهاية المخطّطة')
    expect(say('c4b.long.overtimeValue', 3)).toBe('3 دقائق بعد النهاية المخطّطة')
    expect(say('c4b.long.overtimeValue', 11)).toBe('11 دقيقةً بعد النهاية المخطّطة')
    expect(say('c4b.long.overtimeValue', 100)).toBe('100 دقيقة بعد النهاية المخطّطة')
    expect(say('c4c.end.startBreakMinutes', 0)).toBe('ابدأ استراحة 0 دقيقة')
    expect(say('c4c.end.startBreakMinutes', 1)).toBe('ابدأ استراحة دقيقة واحدة')
    expect(say('c4c.end.startBreakMinutes', 2)).toBe('ابدأ استراحة دقيقتين')
    expect(say('c4c.end.startBreakMinutes', 3)).toBe('ابدأ استراحة 3 دقائق')
    expect(say('c4c.end.startBreakMinutes', 11)).toBe('ابدأ استراحة 11 دقيقةً')
    expect(say('c4c.end.startBreakMinutes', 100)).toBe('ابدأ استراحة 100 دقيقة')
    expect(say('canvas.minimap.summary', 0)).toBe('لا عناصر عند 50٪')
    expect(say('canvas.minimap.summary', 1)).toBe('عنصر واحد عند 50٪')
    expect(say('canvas.minimap.summary', 2)).toBe('عنصران عند 50٪')
    expect(say('canvas.minimap.summary', 3)).toBe('3 عناصر عند 50٪')
    expect(say('canvas.minimap.summary', 11)).toBe('11 عنصرًا عند 50٪')
    expect(say('canvas.minimap.summary', 100)).toBe('100 عنصر عند 50٪')
    expect(say('counter.skippedMany', 0)).toBe('لم يُتخطَّ أي إدخال في المجاميع لأن البيانات بدت خاطئة.')
    expect(say('counter.skippedMany', 1)).toBe('تم تخطي إدخال واحد في المجاميع لأن البيانات بدت خاطئة.')
    expect(say('counter.skippedMany', 2)).toBe('تم تخطي إدخالين في المجاميع لأن البيانات بدت خاطئة.')
    expect(say('counter.skippedMany', 3)).toBe('تم تخطي 3 إدخالات في المجاميع لأن البيانات بدت خاطئة.')
    expect(say('counter.skippedMany', 11)).toBe('تم تخطي 11 إدخالًا في المجاميع لأن البيانات بدت خاطئة.')
    expect(say('counter.skippedMany', 100)).toBe('تم تخطي 100 إدخال في المجاميع لأن البيانات بدت خاطئة.')
    expect(say('deletions.daysLeft', 0)).toBe('بقي 0 يوم')
    expect(say('deletions.daysLeft', 1)).toBe('بقي يوم واحد')
    expect(say('deletions.daysLeft', 2)).toBe('بقي يومان')
    expect(say('deletions.daysLeft', 3)).toBe('بقي 3 أيام')
    expect(say('deletions.daysLeft', 11)).toBe('بقي 11 يومًا')
    expect(say('deletions.daysLeft', 100)).toBe('بقي 100 يوم')
    expect(say('duplicate.done', 0)).toBe('لم تُكرَّر أي صفحة.')
    expect(say('duplicate.done', 1)).toBe('تم تكرار صفحة واحدة.')
    expect(say('duplicate.done', 2)).toBe('تم تكرار صفحتين.')
    expect(say('duplicate.done', 3)).toBe('تم تكرار 3 صفحات.')
    expect(say('duplicate.done', 11)).toBe('تم تكرار 11 صفحةً.')
    expect(say('duplicate.done', 100)).toBe('تم تكرار 100 صفحة.')
    expect(say('editor.block.cards.count', 0)).toBe('لا بطاقات للمراجعة')
    expect(say('editor.block.cards.count', 1)).toBe('بطاقة واحدة للمراجعة')
    expect(say('editor.block.cards.count', 2)).toBe('بطاقتان للمراجعة')
    expect(say('editor.block.cards.count', 3)).toBe('3 بطاقات للمراجعة')
    expect(say('editor.block.cards.count', 11)).toBe('11 بطاقةً للمراجعة')
    expect(say('editor.block.cards.count', 100)).toBe('100 بطاقة للمراجعة')
    expect(say('editor.block.selected', 0)).toBe('لا كتل محددة')
    expect(say('editor.block.selected', 1)).toBe('كتلة واحدة محددة')
    expect(say('editor.block.selected', 2)).toBe('كتلتان محددتان')
    expect(say('editor.block.selected', 3)).toBe('3 كتل محددة')
    expect(say('editor.block.selected', 11)).toBe('11 كتلةً محددة')
    expect(say('editor.block.selected', 100)).toBe('100 كتلة محددة')
    expect(say('focEnd.offer.line', 0)).toBe('لم تتبقَّ دقيقة من الدقائق المخطط لها.')
    expect(say('focEnd.offer.line', 1)).toBe('تبقّت دقيقة واحدة من الدقائق المخطط لها.')
    expect(say('focEnd.offer.line', 2)).toBe('تبقّت دقيقتان من الدقائق المخطط لها.')
    expect(say('focEnd.offer.line', 3)).toBe('تبقّت 3 دقائق من الدقائق المخطط لها.')
    expect(say('focEnd.offer.line', 11)).toBe('تبقّت 11 دقيقةً من الدقائق المخطط لها.')
    expect(say('focEnd.offer.line', 100)).toBe('تبقّت 100 دقيقة من الدقائق المخطط لها.')
    expect(say('guest.badge', 0)).toBe('ضيف، لا صفحات')
    expect(say('guest.badge', 1)).toBe('ضيف، صفحة واحدة')
    expect(say('guest.badge', 2)).toBe('ضيف، صفحتان')
    expect(say('guest.badge', 3)).toBe('ضيف، 3 صفحات')
    expect(say('guest.badge', 11)).toBe('ضيف، 11 صفحةً')
    expect(say('guest.badge', 100)).toBe('ضيف، 100 صفحة')
    expect(say('l7f.resurface.repaired', 0)).toBe('لم يمكن قراءة أي تاريخ مراجعة وعُوملت كأنها لم تُراجع')
    expect(say('l7f.resurface.repaired', 1)).toBe('لم يمكن قراءة تاريخ مراجعة واحد وعُومل كأنه لم يُراجع')
    expect(say('l7f.resurface.repaired', 2)).toBe('لم يمكن قراءة تاريخَي مراجعة وعُوملا كأنهما لم يُراجعا')
    expect(say('l7f.resurface.repaired', 3)).toBe('لم يمكن قراءة 3 تواريخ مراجعة وعُوملت كأنها لم تُراجع')
    expect(say('l7f.resurface.repaired', 11)).toBe('لم يمكن قراءة 11 تاريخ مراجعة وعُوملت كأنها لم تُراجع')
    expect(say('l7f.resurface.repaired', 100)).toBe('لم يمكن قراءة 100 تاريخ مراجعة وعُوملت كأنها لم تُراجع')
    expect(say('l7g.exposure.tooShort', 0)).toBe('تحتاج التغطية إلى 0 كلمة على الأقل. هذا النص فيه 7 كلمات.')
    expect(say('l7g.exposure.tooShort', 1)).toBe('تحتاج التغطية إلى كلمة واحدة على الأقل. هذا النص فيه 7 كلمات.')
    expect(say('l7g.exposure.tooShort', 2)).toBe('تحتاج التغطية إلى كلمتين على الأقل. هذا النص فيه 7 كلمات.')
    expect(say('l7g.exposure.tooShort', 3)).toBe('تحتاج التغطية إلى 3 كلمات على الأقل. هذا النص فيه 7 كلمات.')
    expect(say('l7g.exposure.tooShort', 11)).toBe('تحتاج التغطية إلى 11 كلمةً على الأقل. هذا النص فيه 7 كلمات.')
    expect(say('l7g.exposure.tooShort', 100)).toBe('تحتاج التغطية إلى 100 كلمة على الأقل. هذا النص فيه 7 كلمات.')
    expect(say('offline.stale.count', 0)).toBe('لا شيء · نسخة محفوظة')
    expect(say('offline.stale.count', 1)).toBe('واحد · نسخة محفوظة')
    expect(say('offline.stale.count', 2)).toBe('اثنان · نسخة محفوظة')
    expect(say('offline.stale.count', 3)).toBe('3 · نسخة محفوظة')
    expect(say('offline.stale.count', 11)).toBe('11 · نسخة محفوظة')
    expect(say('offline.stale.count', 100)).toBe('100 · نسخة محفوظة')
    expect(say('outline.truncated', 0)).toBe('لا عناصر معروضة.')
    expect(say('outline.truncated', 1)).toBe('يُعرض عنصر واحد.')
    expect(say('outline.truncated', 2)).toBe('يُعرض عنصران.')
    expect(say('outline.truncated', 3)).toBe('يُعرض أول 3 عناصر.')
    expect(say('outline.truncated', 11)).toBe('يُعرض أول 11 عنصرًا.')
    expect(say('outline.truncated', 100)).toBe('يُعرض أول 100 عنصر.')
    expect(say('s5-rv5x-importer.contents.sectionCount', 0)).toBe('الأقسام: لا شيء')
    expect(say('s5-rv5x-importer.contents.sectionCount', 1)).toBe('الأقسام: واحد')
    expect(say('s5-rv5x-importer.contents.sectionCount', 2)).toBe('الأقسام: اثنان')
    expect(say('s5-rv5x-importer.contents.sectionCount', 3)).toBe('الأقسام: 3')
    expect(say('s5-rv5x-importer.contents.sectionCount', 11)).toBe('الأقسام: 11')
    expect(say('s5-rv5x-importer.contents.sectionCount', 100)).toBe('الأقسام: 100')
    expect(say('terms.count', 0)).toBe('لا مصطلحات')
    expect(say('terms.count', 1)).toBe('مصطلح واحد')
    expect(say('terms.count', 2)).toBe('مصطلحان')
    expect(say('terms.count', 3)).toBe('3 مصطلحات')
    expect(say('terms.count', 11)).toBe('11 مصطلحًا')
    expect(say('terms.count', 100)).toBe('100 مصطلح')
    expect(say('vaultkeys.atrest.error.short', 0)).toBe('استخدم 0 حرف على الأقل.')
    expect(say('vaultkeys.atrest.error.short', 1)).toBe('استخدم حرفًا واحدًا على الأقل.')
    expect(say('vaultkeys.atrest.error.short', 2)).toBe('استخدم حرفين على الأقل.')
    expect(say('vaultkeys.atrest.error.short', 3)).toBe('استخدم 3 أحرف على الأقل.')
    expect(say('vaultkeys.atrest.error.short', 11)).toBe('استخدم 11 حرفًا على الأقل.')
    expect(say('vaultkeys.atrest.error.short', 100)).toBe('استخدم 100 حرف على الأقل.')
  })
})