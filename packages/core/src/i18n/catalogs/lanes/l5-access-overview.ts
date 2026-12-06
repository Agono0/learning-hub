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
  'access.overview.power.content.read': 'Read shared pages and databases',
  'access.overview.power.content.comment': 'Comment on shared pages',
  'access.overview.power.content.create': 'Create pages, cards and collections',
  'access.overview.power.content.edit': 'Edit shared content',
  'access.overview.power.content.delete': 'Delete shared content',
  'access.overview.power.sharing.invite': 'Share pages and manage share links',
  'access.overview.power.sharing.publish': 'Publish pages to the web',
  'access.overview.power.members.read': 'See the member list',
  'access.overview.power.members.invite': 'Invite new members',
  'access.overview.power.members.role': 'Change a member’s role',
  'access.overview.power.members.remove': 'Remove a member',
  'access.overview.power.settings.workspace': 'Change workspace settings',
  'access.overview.power.settings.roles': 'Create and edit custom roles',
  'access.overview.power.settings.domains': 'Manage join domains',
  'access.overview.power.audit.read': 'Read and export the audit log',
  'access.overview.power.billing.view': 'See plan and usage',
  'access.overview.power.billing.manage': 'Change the plan and billing details',
  'access.overview.power.danger.transfer-ownership': 'Transfer workspace ownership',
  'access.overview.power.danger.delete-workspace': 'Delete the workspace',
  'access.overview.power.marketplace.moderate': 'Hide, remove or take down marketplace items',
}
