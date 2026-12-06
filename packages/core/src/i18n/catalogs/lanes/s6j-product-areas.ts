/**
 * Message keys owned by section 6 slice S6-J: plan sharing that leaves the device (LIB-1), the
 * shared-workspace welcome (LIB-2) and the onboarding tips and first run (ONB-1).
 *
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (`packages/core/tests/i18n-lanes.test.ts`). The registration in `./en-lanes`, `./ar-lanes`
 * and `./files` is a generated, shared file the section orchestra applies once (see the slice's
 * SHARED-EDITS list), so until that lands `t()` returns the key itself.
 */
export const en: Record<string, string> = {
  // ── Plan shares: the owner's screen ────────────────────────────────────────────────────────────
  'planShare.panel.title': 'Share this plan',
  'planShare.panel.subtitle':
    'A link that opens one saved study plan. You choose what it shows, and you can withdraw it at any time.',
  'planShare.panel.noPlan': 'Save a weekly plan first; there is nothing to share yet.',
  'planShare.panel.mode': 'What the link shows',
  'planShare.panel.mode.plan': 'The plan: block titles and how far it has got',
  'planShare.panel.mode.countdown': 'Only the countdown: coverage, no titles',
  'planShare.panel.includeExamDate': 'Include the exam date',
  'planShare.panel.includeTargets': 'Include the per-day targets',
  'planShare.panel.visibility': 'Who can open it',
  'planShare.panel.visibility.link': 'Anyone with the link',
  'planShare.panel.visibility.invite': 'Only the person I name',
  'planShare.panel.create': 'Create the link',
  'planShare.panel.creating': 'Creating…',
  'planShare.panel.linkOnce':
    'Copy this link now. Only a hash of it is stored, so it cannot be shown again.',
  'planShare.panel.copy': 'Copy link',
  'planShare.panel.copied': 'Copied',
  'planShare.panel.included': 'Goes out',
  'planShare.panel.excluded': 'Stays with you',
  'planShare.panel.withdraw': 'Withdraw',
  'planShare.panel.withdrawn': 'Withdrawn',
  'planShare.panel.active': 'Active',
  'planShare.panel.empty': 'Nothing has happened with this link yet.',
  'planShare.panel.accepted': 'Accepted by',
  'planShare.panel.copies': 'Copies',
  'planShare.panel.notRecorded':
    'There is no view count and no list of viewers: this app does not record who opened a link.',
  'planShare.panel.invite': 'Invite one person',
  'planShare.panel.handle': 'Their handle',
  'planShare.panel.handleHint': 'The name they use in their own copy of the app.',
  'planShare.panel.inviteConfirm': 'I checked the name this handle belongs to',
  'planShare.panel.inviteCreate': 'Create the invite',
  'planShare.panel.inviteWaiting': 'Waiting for them to accept',
  'planShare.panel.inviteRevoke': 'Revoke',
  'planShare.panel.inviteAccepted': 'Accepted',
  'planShare.panel.error': 'That did not work. Try again.',
  'planShare.action.failed':
    'That did not go through. Nothing changed - check the share list before trying again.',
  'planShare.panel.loadFailed': 'Your shares could not be read.',
  'planShare.panel.open': 'Open the shared page',

  // ── Plan shares: the reader's page ────────────────────────────────────────────────────────────
  'planShare.view.title': 'A shared study plan',
  'planShare.view.publishedAt': 'Shared {date}',
  'planShare.view.mode.plan': 'The plan',
  'planShare.view.mode.countdown': 'Countdown only',
  'planShare.view.blocks': 'Blocks',
  'planShare.view.dailyTarget': '{minutes} min a day',
  'planShare.view.noBlocks': 'This plan has no blocks yet.',
  'planShare.view.completion': '{done} of {total, plural, one {# lesson} other {# lessons}} done',
  'planShare.view.coverage':
    '{percent}% covered ({covered} of {total, plural, one {# unit} other {# units}})',
  'planShare.view.coverageUnknown': 'Coverage is not known for this plan yet.',
  'planShare.view.coverageNotPrediction': 'Coverage is what has been finished, not a forecast.',
  'planShare.view.exam': 'Exam date',
  'planShare.view.daysRemaining': '{days} days to go',
  'planShare.view.minimal': 'This plan is a single block with no daily target.',
  'planShare.view.anyoneWithLink': 'Anyone who has this link can open this page.',
  'planShare.view.excluded': 'Left out',
  'planShare.view.excludedNote': 'The owner chose to leave these out of the link.',
  'planShare.view.readOnly':
    'You are reading. Nothing you do here changes the owner’s plan, and they cannot see that you opened it.',
  'planShare.view.missing': 'This link is not available.',
  'planShare.view.missingBody':
    'It may have been withdrawn, or it may never have existed. Ask the person who shared it for a new link.',

  // ── Plan shares: the fields a payload can leave out ───────────────────────────────────────────
  'planShare.field.noteText': 'note text',
  'planShare.field.cardContents': 'card contents',
  'planShare.field.answerHistory': 'answer history',
  'planShare.field.lapseCounts': 'lapse counts',
  'planShare.field.deviceIds': 'devices',
  'planShare.field.otherPlans': 'other plans',
  'planShare.field.learnerNames': 'learner names',
  'planShare.field.viewerCounts': 'who opened it',
  'planShare.field.examDate': 'exam date',
  'planShare.field.dayTargets': 'per-day targets',
  'planShare.field.title': 'plan title',
  'planShare.field.blockTitles': 'block titles',
  'planShare.field.completionTotals': 'completion totals',
  'planShare.field.courseName': 'course name',
  'planShare.field.daysRemaining': 'days remaining',
  'planShare.field.coverage': 'coverage',
  'planShare.field.publishedAt': 'share date',

  // ── Plan shares: accepting an invite ──────────────────────────────────────────────────────────
  'planShare.accept.title': 'An invite to a shared plan',
  'planShare.accept.body':
    'Accepting adds you to the plan this link shows. Nothing is copied until the owner allows it.',
  'planShare.accept.action': 'Accept the invite',
  'planShare.accept.done': 'Accepted. You can open the shared page now.',
  'planShare.accept.wrongAccount':
    'This invite is for another account. Sign in as the person it names.',
  'planShare.accept.expired': 'This invite has expired. Ask the owner for a new one.',
  'planShare.accept.notFound': 'This invite is not available.',
  'planShare.accept.notPending':
    'This invite is no longer open. It may have expired, been withdrawn, or already been accepted.',
  'planShare.accept.failed': "That invite couldn't be accepted. Try again.",

  // ── Shared workspace welcome (LIB-2) ──────────────────────────────────────────────────────────
  'workspaceWelcome.title': 'You are in {workspace}',
  'workspaceWelcome.invitedBy': '{inviter} invited you as {role}.',
  'workspaceWelcome.role.canEdit':
    'You can read and edit pages here, and your edits are visible to others.',
  'workspaceWelcome.role.canComment':
    'You can read and comment here, but not edit. Your comments are visible to the members.',
  'workspaceWelcome.role.guest':
    'You can see only what was shared with you, and no other part of the workspace.',
  'workspaceWelcome.sees':
    'What this workspace sees about you: your display name, your comments, and your presence only if you turn it on.',
  'workspaceWelcome.aiOn':
    'AI is on in this workspace, so what you ask it is part of the workspace.',
  'workspaceWelcome.aiOff': 'AI is off in this workspace.',
  'workspaceWelcome.attachments': 'Attachments are shared with the members who can read the page.',
  'workspaceWelcome.checklist.title': 'Three things to try',
  'workspaceWelcome.checklist.open': 'Open a page',
  'workspaceWelcome.checklist.comment': 'Leave a comment',
  'workspaceWelcome.checklist.inviteNobody': 'Invite nobody: this workspace is not yours to fill',
  'workspaceWelcome.dismiss': 'Hide this list',
  'workspaceWelcome.dismissNote': 'It does not come back, on this device or any other.',
  'workspaceWelcome.nothingCreated':
    'Nothing was created for you: no sample page, no starter deck.',
  'workspaceWelcome.members': 'Members and roles',
  'workspaceWelcome.pages': 'Pages you can read',
  'workspaceWelcome.skipToContent': 'Skip to the content',
  'workspaceWelcome.loadFailed': 'This workspace could not be read.',
  'workspaceWelcome.tokenMissing': 'This invite link is incomplete. Ask for a new one.',
  'workspaceWelcome.dismissFailed': 'The list could not be hidden. Try again.',
  'workspaceWelcome.memberRole.owner': 'Owner',
  'workspaceWelcome.memberRole.admin': 'Admin',
  'workspaceWelcome.memberRole.editor': 'Editor',
  'workspaceWelcome.memberRole.member': 'Member',
  'workspaceWelcome.memberRole.commenter': 'Commenter',
  'workspaceWelcome.memberRole.viewer': 'Viewer',
  'workspaceWelcome.memberRole.guest': 'Guest',
  'workspaceWelcome.memberRole.teacher': 'Teacher',
  'workspaceWelcome.memberRole.assistant': 'Assistant',
  'sharedChannels.title': 'Shared Materials',
  'sharedChannels.subtitle':
    'Share a deck with a link. When you publish an update, everyone following it merges the change without losing their own notes, progress or scheduling.',
  'sharedChannels.planLink': 'Share a study plan with one link',
  'sharedDetail.loadingTitle': 'Loading channel',
  'sharedDetail.loading': 'Loading…',
  'sharedDetail.notFoundTitle': 'Channel not found',
  'sharedDetail.noId': 'No channel id was given.',
  'sharedDetail.notFound': 'This channel is neither hosted here nor in your subscriptions.',
  'sharedDetail.readFailed.what': 'this channel',
  'sharedDetail.readFailedTitle': 'This channel could not be read',
  'sharedDetail.hostedHere': 'hosted here',
  'sharedDetail.by': 'by {handle}',
  'sharedDetail.currentItems': 'Current items ({count})',
  'sharedDetail.showingFirst': 'Showing the first {shown} of {total} items.',
  'sharedDetail.versionHistory': 'Version history ({count})',
  'sharedDetail.currentTag': '(current)',
  'sharedDetail.noChangelog': 'no changelog',
  'sharedDetail.itemsCount': '{count, plural, one {# item} other {# items}}',
  'sharedDetail.moreItems': '…and {count, plural, one {# more} other {# more}}',
  'sharedDetail.backToShared': 'Back to Shared Materials',

  // ── Onboarding tips (ONB-1) ──────────────────────────────────────────────────────────────────
  'onboardingTips.title': 'Tips',
  'onboardingTips.replay': 'Show the tip again',
  'onboardingTips.reset': 'Reset every tip',
  'onboardingTips.resetBody': 'Every tip you hid comes back. Nothing else changes.',
  'onboardingTips.resetDone': 'Every tip is back.',
  'onboardingTips.silence': 'Hide this tip for good',
  'onboardingTips.silenced': 'Hidden for good',
  'onboardingTips.replayed': 'Shown again',
  'onboardingTips.skip': 'Skip',
  'onboardingTips.later': 'Later',
  'onboardingTips.skipNote': 'Skipping loses nothing; every step stays reachable from settings.',
  'onboardingTips.step': 'Step {n} of {total}',
  'onboardingTips.loadFailed': 'Your tips could not be read.',

  // ── Placement (ONB-1) ────────────────────────────────────────────────────────────────────────
  'placement.title': 'Start where you are',
  'placement.body':
    'A short check can start you further in, instead of at the first lesson. It is optional, and skipping starts at the first lesson.',
  'placement.start': 'Take the short check',
  'placement.skip': 'Start at the first lesson',
  'placement.item': 'Question {n} of {total}',
  'placement.answer': 'Check',
  'placement.result.title': 'You start at {unit}',
  'placement.result.body':
    '{correct} of {total} right. A short check is a rough placement: the plan adjusts as you work, and no lesson is locked.',
  'placement.result.open': 'Open the course',
  'placement.noBank':
    'This course has no questions to place you with yet, so you start at the first lesson.',
  'placement.already': 'You placed at {unit} on {date}.',
  'placement.retake': 'You can take the check again after {date}.',
}
