/**
 * Message keys owned by the access overview (spec 11.103, PRM-1070 to PRM-1079). Add this lane's
 * keys here, in both locales, and nowhere else. Needs one line in lanes/index.ts at integration.
 *
 * The seven limit sentences are separate keys on purpose: the spec asks for each limit to be its
 * own Arabic sentence so the list survives translation in order.
 */
export const en: Record<string, string> = {
  'access.overview.title': 'What you can reach',
  'access.overview.subtitle':
    'Every workspace you are in, the role you hold there, and the items you can read. Counts come from your access, not from what you have opened.',
  'access.overview.error.load': 'Could not load your access. Try again.',
  'access.overview.loading': 'Loading this workspace…',
  'access.overview.retry': 'Try again',
  'access.overview.rows.label': 'Your workspaces',
  'access.overview.row.items':
    '{count, plural, zero {no items you can read} one {# item you can read} two {# items you can read} few {# items you can read} many {# items you can read} other {# items you can read}}',
  'access.overview.row.items.hidden': 'Your access here is paused, so the count is hidden',
  'access.overview.row.open': 'Show items',
  'access.overview.row.close': 'Hide items',
  'access.overview.badge.guest': 'Guest',
  'access.overview.badge.suspended': 'Paused',
  'access.overview.badge.archived': 'Archived',
  'access.overview.role.owner': 'Owner',
  'access.overview.role.admin': 'Admin',
  'access.overview.role.editor': 'Editor',
  'access.overview.role.commenter': 'Commenter',
  'access.overview.role.viewer': 'Viewer',
  'access.overview.powers.heading': 'What you can do here',
  'access.overview.powers.cannot': 'You cannot: {list}.',
  'access.overview.powers.owner': 'Only the owner can: {list}.',
  'access.overview.powers.readonly': 'This workspace is archived, so only the read powers remain.',
  'access.overview.items.heading': 'Items you can read',
  'access.overview.items.manageOnly': 'Only items I can change',
  'access.overview.items.empty': 'Nothing here matches. That is a real answer, not an error.',
  'access.overview.items.root': 'At the top level',
  'access.overview.items.manage': 'You can change this',
  'access.overview.items.link': 'Reached by a link',
  'access.overview.items.truncated':
    'Showing the first {shown} of {total, plural, zero {no items} one {# item} two {# items} few {# items} many {# items} other {# items}}. Search the workspace for the rest.',
  'access.overview.export.action': 'Export my access',
  'access.overview.export.warning':
    'A plain text file, at most {cap} items per workspace. It is yours to keep.',
  'access.overview.admin.heading': 'A person’s access',
  'access.overview.admin.banner':
    'You are reading {person}’s access. They are told that you did, with the time.',
  'access.overview.admin.notice': 'Read by {admin} at {time}.',
  'access.overview.admin.noExport': 'This view cannot be exported: an export leaves the product.',
  'access.overview.empty.title': 'You cannot reach anything yet',
  'access.overview.empty.body':
    'No workspace lists you right now. If you were removed, ask the person who removed you for access again.',
  'access.overview.empty.request': 'Ask for access',
  'access.overview.empty.requestPath': '/settings?tab=access',
  'access.overview.limits.heading': 'What this page cannot tell you',
  'access.overview.limit.link':
    'An item you can reach only through a link you have not opened is marked, not listed with its name.',
  'access.overview.limit.audience':
    'It does not show who else can read an item. That is the item’s own audience, not your view.',
  'access.overview.limit.check':
    'It is never more right than the item itself. If the two disagree, the item decides and the disagreement is a bug we record.',
  'access.overview.limit.suspended':
    'It shows no count for a workspace where your access is paused.',
  'access.overview.limit.export':
    'An admin cannot export your overview for you, and you cannot export someone else’s.',
  'access.overview.limit.activity':
    'It says what you can reach, not what you did. Opens are a separate report.',
  'access.overview.limit.security':
    'Nothing here weakens a permission check. If this page and a security rule disagree, the rule wins and the decision is recorded.',
  // One label per capability the roles screen can show. The screen reads this first and falls
  // back to the catalog's own English label, so a capability added later still says something
  // readable. The six capabilities with no label have no row on that screen and no key here.
  'access.overview.power.content.read': 'Read shared pages and databases',
  'access.overview.power.content.comment': 'Comment on shared pages',
  'access.overview.power.content.create': 'Create pages, cards and collections',
  'access.overview.power.content.edit': 'Edit shared content',
  'access.overview.power.capture.read': 'Read the capture inbox, review list and tags',
  'access.overview.power.capture.rules': 'Run and undo capture rules',
  'access.overview.power.capture.organize': 'Organize captured items in bulk',
  'access.overview.power.content.delete': 'Delete shared content',
  'access.overview.power.row.read': 'Read database rows',
  'access.overview.power.row.write': 'Create and edit database rows',
  'access.overview.power.content.export': 'Take content out of the app as a file',
  'access.overview.power.sharing.invite': 'Share pages and manage share links',
  'access.overview.power.sharing.publish': 'Publish pages to the web',
  'access.overview.power.members.read': 'See the member list',
  'access.overview.power.members.invite': 'Invite new members',
  'access.overview.power.members.role': "Change a member's role",
  'access.overview.power.members.remove': 'Remove a member',
  'access.overview.power.settings.workspace': 'Change workspace settings',
  'access.overview.power.webhooks.read': 'Read webhook endpoints, events and deliveries',
  'access.overview.power.webhooks.write': 'Create and update webhook endpoints',
  'access.overview.power.webhooks.secrets': 'Rotate webhook secrets',
  'access.overview.power.webhooks.deliver': 'Replay webhook deliveries and test inbound webhooks',
  'access.overview.power.settings.roles': 'Create and edit custom roles',
  'access.overview.power.settings.domains': 'Manage join domains',
  'access.overview.power.audit.read': 'Read and export the audit log',
  'access.overview.power.billing.view': 'See plan and usage',
  'access.overview.power.billing.manage': 'Change the plan and billing details',
  'access.overview.power.danger.transfer-ownership': 'Transfer workspace ownership',
  'access.overview.power.danger.delete-workspace': 'Delete the workspace',
  'access.overview.power.marketplace.moderate': 'Hide, remove or take down marketplace items',
  'access.overview.power.channel.moderate': 'Close reports on a share channel',
  'access.overview.power.backup.read': "Read this install's backups",
  'access.overview.power.backup.restore': 'Restore this install from a backup',
  'access.overview.power.calendar.feeds': "Manage this install's calendar feeds",
  'access.overview.power.embeddings.manage': "Rebuild this install's embeddings",
  'access.overview.power.insights.read': "Read this install's usage insights",
  'access.overview.power.leagues.remote': 'Reach the remote leagues service',
  'access.overview.power.online.manage': "Manage this install's online presence",
  'access.overview.power.push.manage': "Manage this install's push keys",
  'access.overview.power.settings.read': "Read this install's settings",
  'access.overview.power.settings.write': "Change this install's settings",
  'access.overview.power.social.leaderboard': "Sync this install's leaderboard",
  'access.overview.power.automation.read': 'See automations, their runs and their drops',
  'access.overview.power.automation.write': 'Create, edit, run and pause automations',
  'access.overview.power.exam.read': 'See exam profiles, sittings and results',
  'access.overview.power.exam.sit': 'Sit an exam and submit answers',
  'access.overview.power.courses.staff': 'Teach a course: manage its roster and banks',
  'access.overview.power.collab.edit': 'Edit a page with other people in real time',
  'access.overview.power.study.state': "Read and write a learner's study state",
  'access.overview.power.ink.read': 'Read handwriting search and its recognized text',
  'access.overview.power.ink.write':
    'Opt a notebook into handwriting search and write its recognized text',
  'access.overview.power.reading.read': 'Read book pages and reader documents',
  'access.overview.power.habits.read': 'See habits, their plans, entries and reminders',
  'access.overview.power.habits.write': 'Create, edit, check in and delete habits',
  'access.overview.power.vault.read': 'Read Secrets',
  'access.overview.power.vault.write': 'Add to and change Secrets',
  'access.overview.power.session.manage': 'Read, record and change focus-session records',
  'access.overview.power.security.staff': 'Review and act on quarantined content',
  'access.overview.power.ai:invoke': 'Run AI features and use your AI credit',
}
