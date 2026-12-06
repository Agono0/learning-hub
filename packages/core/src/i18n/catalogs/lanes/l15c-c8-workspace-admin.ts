/**
 * Message keys owned by the workspace and admin surfaces unit C8 added: announcements, handover,
 * restore points, storage and managed policy (spec 15.22, 15.40, 15.43, 15.21 and 25 PLAT-270..273).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 *
 * Count messages are phrased without a count on purpose: a counted message in Arabic needs its six
 * plural branches, and every number these screens show is a size or a date, not a thing being
 * counted back to the reader.
 */
export const en: Record<string, string> = {
  'c8.tab.list': 'Console sections',
  'c8.tab.overview': 'Overview',
  'c8.tab.workspace': 'Workspace',
  'c8.tab.noWorkspace':
    'You are not a member of a workspace yet, so there is nothing to manage here.',
  'c8.workspace.pick': 'Workspace',
  'c8.workspace.acting': 'This console acts on',
  'c8.saved': 'Saved.',
  'c8.refused': 'Refused',

  'c8.ann.title': 'Announcement to everyone',
  'c8.ann.body':
    'One banner for the whole workspace, signed with your name and the date. Publishing a new one replaces the banner, and the earlier one stays in the record.',
  'c8.ann.titleField': 'Title',
  'c8.ann.bodyField': 'What you want to say',
  'c8.ann.expires': 'Stops showing after (optional)',
  'c8.ann.publish': 'Publish to everyone',
  'c8.ann.live': 'Live banner',
  'c8.ann.none': 'Nothing is live, so members see no banner.',
  'c8.ann.dismiss': 'Dismiss this banner',
  'c8.ann.dismissed': 'You dismissed this banner. It stays in the record below.',
  'c8.ann.record': 'Record',
  'c8.ann.recordEmpty': 'Nothing has been published yet.',
  'c8.ann.expired': 'expired',
  'c8.ann.signed': 'Published by {name} on {date}',
  'c8.ann.replaces': 'Publishing replaces the banner from {date}; that one stays in the record.',

  'c8.ho.title': 'Handover',
  'c8.ho.body':
    'What a leaving member still holds, named before they leave so nothing quietly dies with their account.',
  'c8.ho.pick': 'Member who is leaving',
  'c8.ho.none': 'Choose the member who is leaving to see the checklist.',
  'c8.ho.empty':
    'No pending invites for this member. Nothing else was checked, so this does not say they hold nothing.',
  'c8.ho.blocking': 'Blocks the handover',
  'c8.ho.advisory': 'Advisory',
  'c8.ho.resolve': 'Mark resolved',
  'c8.ho.resolved': 'Resolved by {name} on {date}',
  'c8.ho.canTransfer': 'Nothing this screen checked blocks the handover.',
  'c8.ho.offerInvite':
    'There is no other member to hand this to yet. Invite someone, then resolve it.',
  'c8.ho.sources':
    'Read here: pending invites only. Automations, API keys, webhooks and the billing contact are not read by this screen yet, and are not shown as empty.',

  'c8.rp.title': 'Restore points',
  'c8.rp.body':
    'A point is this workspace’s pages and links as they were. Taking one writes it here; restoring one adds back the pages it holds and deletes nothing.',
  'c8.rp.take': 'Take a restore point now',
  'c8.rp.taken': 'Restore point taken.',
  'c8.rp.none': 'No restore point has been taken yet, so there is nothing to go back to.',
  'c8.rp.newest': 'Newest point',
  'c8.rp.age': '{hours} hours old',
  'c8.rp.cadence':
    'The product takes one every six hours. Until that scheduler runs, this button is what takes one.',
  'c8.rp.keep':
    'Keeps the last {count, plural, zero {no points} one {# point} two {# points} few {# points} many {# points} other {# points}}.',
  'c8.rp.captures': 'Holds',
  'c8.rp.radius': 'What a restore would undo',
  'c8.rp.typed': 'Type the workspace name to confirm',
  'c8.rp.restore': 'Restore this point',
  'c8.rp.wrong': 'The name did not match, so nothing was restored.',
  'c8.rp.done':
    '{count, plural, zero {no pages restored} one {# page restored} two {# pages restored} few {# pages restored} many {# pages restored} other {# pages restored}}.',
  'c8.rp.banner': 'Members see',
  'c8.rp.kept': 'Newer points',

  'c8.st.title': 'Storage',
  'c8.st.body': 'What this workspace holds, measured when you opened this screen.',
  'c8.st.matches': 'The parts add up to the total.',
  'c8.st.mismatch': 'The parts do not add up to the total; the difference is {bytes}.',
  'c8.st.largest': 'Largest items',
  'c8.st.notMetered': 'Not counted here',
  'c8.st.bound':
    'The list stops at {count, plural, zero {no items} one {# item} two {# items} few {# items} many {# items} other {# items}}; the rest are counted in the totals.',

  'c8.mp.title': 'Managed policy',
  'c8.mp.body':
    'What an organization has switched off for this workspace, and when each change takes effect.',
  'c8.mp.feature': 'Feature',
  'c8.mp.codePath': 'Code path',
  'c8.mp.allowed': 'allowed',
  'c8.mp.refused': 'refused',
  'c8.mp.timing': 'Applies',
  'c8.mp.sync': 'Sync decision',
  'c8.mp.syncAllowed': 'Sync runs on this network.',
  'c8.mp.syncBlocked': 'Sync is off here: {reason}.',
  'c8.mp.updates': 'Updates',
  'c8.mp.channel': 'Update channel',
  'c8.mp.paused': 'Pause updates',
  'c8.mp.checkAllowed': 'An update check runs.',
  'c8.mp.checkPaused': 'No update check runs while updates are paused.',
  'c8.mp.install': 'A {channel} build may install.',
  'c8.mp.installRefused': 'A {channel} build will not install under this policy.',
  'c8.mp.effect': 'Takes effect at the next update check, with no restart.',
  'c8.mp.unenroll':
    'When the policy lifts, a value you chose stays and one the policy forced goes back to its default.',
  'c8.mp.managedLine': 'This device shows the managed line beside these settings.',
  'c8.mp.organization': 'No organization-bound network call exists in this version.',
  'c8.mp.existing': 'Content already created stays readable whatever the policy says.',

  'c8.sec.boundary':
    'The list gates this workspace’s data only: signing in, the account’s own settings and other workspaces stay reachable.',
  'c8.sec.travel':
    'Locked out while travelling? Ask the owner to add the network you are on, or contact support. Break-glass is for a workspace locked out of itself.',
  'c8.sec.label': 'Label',
  'c8.sec.labelHint': 'Whose network this is, so the entry still means something later.',
  'c8.sec.checkAddress': 'Check an address against this list',
  'c8.sec.checkInside': '{address} is inside {cidr}.',
  'c8.sec.checkOutside': '{address} is not on this list, so it would be refused.',
  'c8.sec.checkEmpty': 'The list is empty, so every address is allowed.',
  'c8.sec.hasFactor': 'I already use a second factor on my own account',
  'c8.sec.factorRequired': 'Set up your own second factor first, then come back.',
  'c8.sec.statusNotRequired': 'A second factor is not required.',
  'c8.sec.testPassword': 'Test a password against these rules',
  'c8.sec.testPasses': 'This password passes the rules as they stand.',
  'c8.sec.breached': 'This password appears in a known breach list',
  'c8.sec.ssoExclusion':
    'Members who sign in through your identity provider follow its password rules, not these.',
}
