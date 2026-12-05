/**
 * Message keys with the prefix diagnostics, split out of l3-designer-settings so a surface
 * that paints one of these families does not carry the other eleven. Keys are unchanged and keep
 * their original text; the split is proven by packages/core/tests/i18n-lane-split.test.ts, which
 * asserts that the union of the split lanes is exactly the old key set, with no key in two lanes.
 */
export const en: Record<string, string> = {
  'diagnostics.hub.title': 'Diagnostics',
  'diagnostics.common.measured': 'measured {at} UTC',
  'diagnostics.common.at': 'at {commit}',
  'diagnostics.common.showingFirst': 'Showing the first {shown} of {total}.',
  'diagnostics.common.bytes.gb': 'GB',
  'diagnostics.common.bytes.mb': 'MB',
  'diagnostics.common.bytes.kb': 'KB',
  'diagnostics.common.bytes.bytes': 'bytes',
  'diagnostics.verify.title': 'Verify changed',
  'diagnostics.verify.subtitle':
    'The typecheck and the tests that cover the files a branch changed, run in one go.',
  'diagnostics.verify.unmeasured':
    'No verification report in this build. Run npm run verify:changed to write one.',
  'diagnostics.verify.verified': 'Verified',
  'diagnostics.verify.notVerified': 'Not verified',
  'diagnostics.verify.notVerifiedHint':
    'At least one run did not finish, so nothing is known about those files. A run the box killed is not a pass, and it is not a failure of the code either.',
  'diagnostics.verify.verdict.pass': 'pass',
  'diagnostics.verify.verdict.fail': 'fail',
  'diagnostics.verify.verdict.didNotFit': 'did not fit',
  'diagnostics.verify.verdict.timedOut': 'timed out',
  'diagnostics.verify.verdict.notRun': 'not run',
  'diagnostics.verify.column.file': 'file',
  'diagnostics.verify.column.partition': 'partition',
  'diagnostics.verify.column.exit': 'exit',
  'diagnostics.verify.column.peak': 'peak',
  'diagnostics.verify.column.verdict': 'verdict',
  'diagnostics.verify.peak': '{megabytes} MB',
  'diagnostics.verify.summary': '{passed} passed, {failed} failed, {unverified} did not finish',
  'diagnostics.verify.tests.title': 'Tests',
  'diagnostics.verify.tests.notRun': 'Not run in {workspace}: {why}',
  'diagnostics.verify.union':
    'Covered {covered} of {project} project files; {missing} were outside this run by design. Highest peak {peak} MB on a {box} box.',
  'diagnostics.verify.limits.title': 'What a pass here does not mean',
  'diagnostics.verify.skipped.title': 'Skipped',
  'diagnostics.verify.skipped.row': '{file} - {why}',
  'diagnostics.verify.empty.title': 'Nothing to verify',
  'diagnostics.verify.empty.body':
    'No changed file is a typecheck input: the change is documentation, configuration or a dotfile.',
  'diagnostics.spec.title': 'Spec honesty',
  'diagnostics.spec.subtitle':
    'What the specification cites, what it defines, and where the two disagree.',
  'diagnostics.spec.unmeasured':
    'The check has not written its result yet. Run it with UPDATE_SPEC_HONESTY=1 and reload.',
  'diagnostics.spec.counts':
    '{files, plural, zero {no files} one {# file} two {# files} few {# files} many {# files} other {# files}}, {definitions, plural, zero {no ids defined} one {# id defined} two {# ids defined} few {# ids defined} many {# ids defined} other {# ids defined}}, {citations, plural, zero {no citations} one {# citation} two {# citations} few {# citations} many {# citations} other {# citations}}',
  'diagnostics.spec.listsFromCheck':
    'The per-file lists come from the check run; this build carries the counts only.',
  'diagnostics.spec.dangling.title': 'Dangling citations',
  'diagnostics.spec.dangling.hint': 'cited, never defined. Growth fails the check.',
  'diagnostics.spec.dangling.emptyTitle': 'No dangling citations',
  'diagnostics.spec.dangling.emptyBody':
    'Every id this tree cites is defined in it. Nothing to fix here.',
  'diagnostics.spec.duplicates.title': 'Ids defined twice',
  'diagnostics.spec.duplicates.hint': 'a duplicate fails even when the texts agree.',
  'diagnostics.spec.duplicates.emptyTitle': 'No id is defined twice',
  'diagnostics.spec.duplicates.emptyBody': 'Every id in this tree has exactly one definition.',
  'diagnostics.spec.unpinned.title': 'Headers without a pin',
  'diagnostics.spec.unpinned.hint':
    'a wording check, not an integrity one: a pin written differently counts here.',
  'diagnostics.spec.unpinned.section': 'Headers without a pin in the stated wording',
  'diagnostics.spec.unpinned.emptyTitle': 'Every header carries its pin',
  'diagnostics.spec.unpinned.emptyBody':
    'Each file states the commit its claims were checked against.',
  'diagnostics.capacity.title': 'Capacity',
  'diagnostics.capacity.subtitle':
    'How big the database is, what grows too fast, and the limits the worker runs under.',
  'diagnostics.capacity.unmeasured':
    'No measurement has been written yet. Run the capacity check to write one.',
  'diagnostics.capacity.source.fixture': 'fixture numbers',
  'diagnostics.capacity.source.statistics': 'database statistics',
  'diagnostics.capacity.retention':
    'history kept {days, plural, zero {no days} one {# day} two {# days} few {# days} many {# days} other {# days}}',
  'diagnostics.capacity.contract.title': 'The observability contract',
  'diagnostics.capacity.contract.families': 'Record families',
  'diagnostics.capacity.contract.dimensions': 'Counts group by',
  'diagnostics.capacity.contract.refused': 'Refused as a dimension',
  'diagnostics.capacity.contract.notRecorded': 'Not recorded',
  'diagnostics.capacity.contract.kept':
    '{days, plural, zero {not kept} one {# day} two {# days} few {# days} many {# days} other {# days}}',
  'diagnostics.capacity.contract.values': '{count} values',
  'diagnostics.capacity.contract.source.configuration': 'set by this app',
  'diagnostics.capacity.contract.source.platform': "the platform's",
  'diagnostics.capacity.contract.source.personHistory': "the person's own history",
  'diagnostics.capacity.contract.why.privacy': 'privacy',
  'diagnostics.capacity.contract.why.cost': 'cost',
  'diagnostics.capacity.contract.why.personRecord': 'answerable from the person record',
  'diagnostics.capacity.tablesMeasured': 'Tables measured',
  'diagnostics.capacity.growing': 'Growing past 20 percent',
  'diagnostics.capacity.notReported': 'Not reported by statistics',
  'diagnostics.capacity.flags.title': 'Growth flags',
  'diagnostics.capacity.flags.row': '{table} grew {percent} percent week over week',
  'diagnostics.capacity.flags.emptyTitle': 'Nothing grew past the share',
  'diagnostics.capacity.flags.emptyBody': 'Every table stayed inside 20 percent week over week.',
  'diagnostics.capacity.tables.title': 'Tables',
  'diagnostics.capacity.tables.header.table': 'Table',
  'diagnostics.capacity.tables.header.rows': 'Rows (estimate)',
  'diagnostics.capacity.tables.header.size': 'Size',
  'diagnostics.capacity.tables.missing':
    'Not reported: {tables}. A table that is missing is missing, not flat.',
  'diagnostics.capacity.limits.title': 'Limits and budgets',
  'diagnostics.capacity.budgets.title': 'Storage budgets',
  'diagnostics.capacity.budgets.perCourse': '{size} per course',
  'diagnostics.capacity.budgets.perAccount': '{size} per account',
  'diagnostics.capacity.backlog.title': 'Backlog alert',
  'diagnostics.capacity.backlog.over': 'over {depth} for two runs',
  'diagnostics.capacity.jobs.header.job': 'Job',
  'diagnostics.capacity.jobs.header.concurrency': 'Concurrency',
  'diagnostics.capacity.jobs.header.batch': 'Batch',
  'diagnostics.capacity.jobs.header.timeout': 'Timeout',
  'diagnostics.capacity.jobs.seconds': '{seconds}s',
  'diagnostics.hub.subtitle':
    "What the app knows about itself: the specification's own checks, and how big it is.",
  'diagnostics.hub.specHonesty.title': 'Spec honesty',
  'diagnostics.hub.specHonesty.body':
    'Citations the specification makes that nothing defines, ids defined twice, and headers without a pin.',
  'diagnostics.hub.capacity.title': 'Capacity',
  'diagnostics.hub.capacity.body':
    'How big the database is, which tables grew past the share, and the limits the worker runs under.',
  'diagnostics.hub.open': 'Open',
  'diagnostics.hub.note':
    'The first two screens read a written measurement rather than computing one, so the number is tied to the run that produced it and opening a screen costs a file read. The link screen runs its own bounded check when it opens, and says when.',
  'diagnostics.hub.unmeasured': 'no measurement written yet',
  'diagnostics.hub.reading': 'reading the last measurement',
  'diagnostics.hub.summary.specHonesty':
    '{dangling, plural, zero {no dangling citations} one {# dangling citation} two {# dangling citations} few {# dangling citations} many {# dangling citations} other {# dangling citations}}, {duplicates, plural, zero {no duplicate ids} one {# duplicate id} two {# duplicate ids} few {# duplicate ids} many {# duplicate ids} other {# duplicate ids}}, {when} at {commit}',
  'diagnostics.hub.summary.capacity':
    '{tables, plural, zero {no tables} one {# table} two {# tables} few {# tables} many {# tables} other {# tables}}, {growing, plural, zero {none growing} one {# growing} two {# growing} few {# growing} many {# growing} other {# growing}}, {when}',
  'diagnostics.hub.summary.fixture': ', fixture numbers',
  'diagnostics.hub.when.justNow': 'measured just now',
  'diagnostics.hub.when.minutes': 'measured {count, plural, one {# minute} other {# minutes}} ago',
  'diagnostics.hub.when.hours': 'measured {count, plural, one {# hour} other {# hours}} ago',
  'diagnostics.hub.when.days': 'measured {count, plural, one {# day} other {# days}} ago',
  'diagnostics.hub.when.never': 'never measured',
  'diagnostics.hub.links.title': 'Note and card links',
  'diagnostics.hub.links.body':
    'Cards that name a note you deleted, and note bullets that name a card you deleted.',
  'diagnostics.hub.summary.links':
    '{cards, plural, zero {no card names a deleted note} one {# card names a deleted note} other {# cards name a deleted note}}, {bullets, plural, zero {no bullet names a deleted card} one {# bullet names a deleted card} other {# bullets name a deleted card}}',
  'diagnostics.links.title': 'Note and card links',
  'diagnostics.links.subtitle':
    'Cards and note bullets that still point at a row you deleted. Clearing a link keeps the row and removes only the pointer.',
  'diagnostics.links.state.clean': 'nothing to fix',
  'diagnostics.links.state.dirty': 'links to fix',
  'diagnostics.links.checkedAt': 'checked {when}',
  'diagnostics.links.limit': 'up to {count, plural, one {# row} other {# rows}} per run',
  'diagnostics.links.reachedLimit':
    'The read stopped at the limit, so the counts are floors. Clear what is listed, then check again.',
  'diagnostics.links.cards': 'Cards naming a deleted note',
  'diagnostics.links.cards.body':
    'The card keeps its text and its schedule. Only the note it came from is gone.',
  'diagnostics.links.bullets': 'Note bullets naming a deleted card',
  'diagnostics.links.bullets.body': 'The bullet prints a card number that opens nothing.',
  'diagnostics.links.why':
    'Clearing a link never deletes a card or a note. It removes the pointer, so the row stops claiming something that is not there. Deleting a note, a card or a deck now clears the other side itself; this screen is for the rows that were left behind before that.',
  'diagnostics.links.fix': 'Clear the dead links',
  'diagnostics.links.fixing': 'Clearing',
  'diagnostics.links.recheck': 'Check again',
  'diagnostics.links.fixed': 'What the fix did',
  'diagnostics.links.fixed.body':
    'Cleared {cards, plural, one {# card link} other {# card links}} and {bullets, plural, one {# bullet link} other {# bullet links}}. {left, plural, zero {Nothing is left.} one {# row is left.} other {# rows are left.}}',
  'diagnostics.links.deferred':
    '{count, plural, one {# row} other {# rows}} left for the next run, because one run is capped.',
  'diagnostics.links.clean.title': 'Nothing points at a deleted row',
  'diagnostics.links.clean.body':
    'Every card that names a note names one that exists, and every note bullet that names a card names one that exists.',
  'diagnostics.links.error': 'The check could not run, so this screen knows nothing yet.',
  'diagnostics.links.failed': 'The fix did not run. Nothing was changed.',
  'diagnostics.hub.integrity.title': 'Data integrity',
  'diagnostics.hub.integrity.body':
    'What has gone silently wrong in your own data: bytes nothing names, references to things that are gone, and repairs that are bounded.',
  'diagnostics.hub.summary.integrity':
    '{problems, plural, zero {nothing to fix} one {# row} other {# rows}}, {repairable, plural, zero {none repairable} one {# repairable} other {# repairable}}, {bytes}',
  'diagnostics.integrity.title': 'Data integrity',
  'diagnostics.integrity.subtitle':
    'Leftovers in your own data that nothing tells you about: attachment bytes nothing names, index rows for rows that are gone, and references pointing at something that is not there.',
  'diagnostics.integrity.state.clean': 'nothing found',
  'diagnostics.integrity.state.dirty': 'leftovers found',
  'diagnostics.integrity.error': 'The check could not run, so this screen knows nothing yet.',
  'diagnostics.integrity.checkedAt': 'checked {when}',
  'diagnostics.integrity.limit': 'up to {count, plural, one {# row} other {# rows}} per repair',
  'diagnostics.integrity.scanIncomplete':
    'A read hit its row cap, so the attachment repair is refused: it could not see every file that is still in use. Nothing was deleted.',
  'diagnostics.integrity.problems': 'Rows found',
  'diagnostics.integrity.repairable': 'Can be repaired',
  'diagnostics.integrity.reported': 'Reported only',
  'diagnostics.integrity.bytes': 'Disk they hold',
  'diagnostics.integrity.fix': 'Repair',
  'diagnostics.integrity.fixing': 'Repairing',
  'diagnostics.integrity.fixAll': 'Repair everything that can be repaired',
  'diagnostics.integrity.recheck': 'Check again',
  'diagnostics.integrity.failed': 'The repair did not run. Nothing was changed.',
  'diagnostics.integrity.fixed': 'What the repair did',
  'diagnostics.integrity.fixed.body':
    'Changed {rows, plural, one {# row} other {# rows}} and freed {bytes}. {left, plural, zero {Nothing is left.} one {# row is left.} other {# rows are left.}}',
  'diagnostics.integrity.reportOnly': 'reported, not repaired',
  'diagnostics.integrity.check.count': '{count, plural, zero {none} one {# row} other {# rows}}',
  'diagnostics.integrity.check.orphanBytes.title': 'Attachment bytes nothing names',
  'diagnostics.integrity.check.orphanBytes.body':
    'Deleting a file from the vault keeps its bytes, and nothing ever removes a blob. These are the bytes no live file row names: a page that shows a file needs a live row, so taking these cannot break an embed that works.',
  'diagnostics.integrity.check.brokenEmbed.title': 'Page images whose file is gone',
  'diagnostics.integrity.check.brokenEmbed.body':
    'A page names a file that has no row, or that you deleted from the vault. Reported only: the page is yours, and deleting the block would be the wrong fix.',
  'diagnostics.integrity.check.staleSearchRows.title': 'Search rows that disagree with their page',
  'diagnostics.integrity.check.staleSearchRows.body':
    'A search row says a page is live when it is in the trash, or the other way round, so search shows a page you deleted. The repair writes what the page says, and removes rows whose page is not there at all.',
  'diagnostics.integrity.check.orphanEmbeddings.title': 'Vectors for rows that are gone',
  'diagnostics.integrity.check.orphanEmbeddings.body':
    'The related-content index has no foreign key and is a cache, so a deleted note or card leaves its vector behind. The repair deletes them; they are rebuilt when the content comes back.',
  'diagnostics.integrity.check.orphanBullets.title': 'Bullets under a note that is gone',
  'diagnostics.integrity.check.orphanBullets.body':
    'A bullet points at a note that is not there. Deleting a note clears these, and nothing in the schema enforces it, so this is a guard as much as a repair.',
  'diagnostics.integrity.check.danglingNoteLinks.title': 'Wiki links to a note that is gone',
  'diagnostics.integrity.check.danglingNoteLinks.body':
    'A link points at a note that is not there, or comes from one. Deleting a note clears these, and nothing in the schema enforces it, so this is a guard as much as a repair.',
  'diagnostics.integrity.check.brokenRelationCell.title':
    'Relation cells pointing at a row that is gone',
  'diagnostics.integrity.check.brokenRelationCell.body':
    'A relation cell names a row that no longer exists. Reported only here: the repair belongs to the database relation path, which writes a cell the way the grid does, with its validation and history.',
  'diagnostics.integrity.reason.noLiveFileRow': 'no live file row names it',
  'diagnostics.integrity.reason.noFileRow': 'no file with this id',
  'diagnostics.integrity.reason.fileDeleted': 'the file was deleted from the vault',
  'diagnostics.integrity.reason.noPage': 'the page is not there',
  'diagnostics.integrity.reason.trashFlag': 'the trash flag is wrong',
  'diagnostics.integrity.reason.rowGone': 'the row is gone',
  'diagnostics.integrity.reason.noteGone': 'the note is gone',
  'diagnostics.integrity.reason.targetGone': 'the target row is gone',
  'diagnostics.integrity.reason.unknown': 'another reason',
  'diagnostics.integrity.outcome.cleared':
    '{count, plural, zero {nothing changed} one {# row changed} other {# rows changed}}',
  'diagnostics.integrity.outcome.deferred':
    '{count, plural, one {# row} other {# rows}} left for the next run',
  'diagnostics.integrity.outcome.refused': 'refused, the scan was truncated',
  'diagnostics.integrity.outcome.reportOnly': 'reported only, nothing is repaired',
  'diagnostics.duplicates.title': 'Duplicate rows',
  'diagnostics.duplicates.subtitle':
    'Rows that break a uniqueness rule this app relies on: two certificates for one course, two enrolments for one learner, two leaders in one guild. It also says whether the index that should have prevented it is still there.',
  'diagnostics.duplicates.state.clean': 'nothing repeated',
  'diagnostics.duplicates.state.dirty': 'rows repeat',
  'diagnostics.duplicates.error': 'The check could not run, so this screen knows nothing yet.',
  'diagnostics.duplicates.checkedAt': 'checked {when}',
  'diagnostics.duplicates.clean.title': 'No key repeats',
  'diagnostics.duplicates.clean.body':
    'Every uniqueness rule this screen checks holds in the data, and the indexes that enforce them are in place.',
  'diagnostics.duplicates.set.certificate.title': 'One certificate per course',
  'diagnostics.duplicates.set.certificate.body':
    'A certificate is a claim to a third party, so two of them for one course is a claim problem before it is a data problem.',
  'diagnostics.duplicates.set.enrolment.title': 'One enrolment per learner per course',
  'diagnostics.duplicates.set.enrolment.body':
    'Two enrolment rows for one learner on one course, whatever state they carry.',
  'diagnostics.duplicates.set.guild.title': 'One leader per guild',
  'diagnostics.duplicates.set.guild.body':
    'A guild with two leaders cannot decide who speaks for it. Nothing in the schema prevents this one.',
  'diagnostics.duplicates.group': '{count, plural, one {# row} other {# rows}}',
  'diagnostics.duplicates.severity.s2': 'claim problem',
  'diagnostics.duplicates.severity.ticket': 'to fix',
  'diagnostics.duplicates.constraint.present': 'the index is in place',
  'diagnostics.duplicates.constraint.absent': 'the index is not there',
  'diagnostics.duplicates.constraint.none': 'nothing enforces this',
  'diagnostics.duplicates.liveIndex': 'enforced here by {index}',
  'diagnostics.duplicates.age': 'first {earliest}, last {latest}',
  'diagnostics.duplicates.unchecked.title': 'Not checked',
  'diagnostics.duplicates.unchecked.body':
    'What this screen could not check, and why. Nothing here is a pass.',
  'diagnostics.duplicates.unchecked.index': 'a unique index with no check behind it: {index}',
  'diagnostics.duplicates.reachedLimit':
    'A read hit its row cap, so a count on this screen is a floor, not a total.',
  'diagnostics.duplicates.why':
    'Nothing here deletes anything: which row is the real one is a decision, not a repair.',
  'diagnostics.duplicates.recheck': 'Check again',
  'diagnostics.hub.duplicates.title': 'Duplicate rows',
  'diagnostics.hub.duplicates.body':
    'Rows that break a uniqueness rule, and whether the index behind it is still there.',
  'diagnostics.hub.outbound.title': 'Outbound requests',
  'diagnostics.hub.outbound.body':
    'The checks a request leaving the app passes first: refused addresses, unfollowed redirects, no fallback.',
}
