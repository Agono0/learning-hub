/**
 * Message keys owned by lane A16: idea inbox links and promoted projects (spec 32), quotes (spec 34)
 * and the daily briefing (spec 35). Add this lane's keys here, in both locales, and nowhere else.
 * Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'ideas.links.title': 'Links',
  'ideas.links.none': 'No links yet',
  'ideas.links.add': 'Link',
  'ideas.links.target': 'Link to idea',
  'ideas.links.type': 'How they relate',
  'ideas.links.context': 'Why (optional)',
  'ideas.links.save': 'Save link',
  'ideas.links.cancel': 'Cancel',
  'ideas.links.remove': 'Remove link',
  'ideas.links.out': 'to {title}',
  'ideas.links.in': 'from {title}',
  'ideas.links.error': 'Could not save the link.',
  'ideas.links.type.related': 'related',
  'ideas.links.type.supports': 'supports',
  'ideas.links.type.contradicts': 'contradicts',
  'ideas.links.type.refines': 'refines',
  'ideas.links.type.parent-of': 'parent of',
  'ideas.projects.title': 'Projects from ideas',
  'ideas.projects.empty': 'Promote an idea and its project shows up here.',
  'ideas.projects.from': 'from "{title}"',
  'ideas.projects.fromDeleted': 'its idea was deleted',
  'ideas.projects.status': 'Status: {status}',
  'ideas.projects.error': 'Could not load the projects.',
}
