/**
 * The words of the skill graph editor (spec 05.26 KNW-351): subjects, skills, the links between
 * them, the counts line and every refusal the route can return. `apps/web/src/lib/skill-graph-copy.ts`
 * reads them through a translator, so the screen's copy is in a lane the gates can see.
 */
export const en = {
  'skillgraph.title': 'Skill graph',
  'skillgraph.intro':
    'Draw what has to be learned before what. Pick a subject, add skills, and join them: an arrow from A to B means A is needed before B.',
  'skillgraph.notDriving':
    'This graph is authored here and does not yet decide what unlocks for learners. Linking it to unlocking is still to come.',
  'skillgraph.subjects': 'Subjects',
  'skillgraph.subjectName': 'Subject name',
  'skillgraph.addSubject': 'Add subject',
  'skillgraph.noSubjects': 'No subjects yet. Add one to start drawing.',
  'skillgraph.deleteSubject': 'Delete subject',
  'skillgraph.confirmDeleteSubject': 'Delete this subject with all its skills and links?',
  'skillgraph.pickSubject': 'Pick a subject to edit its graph.',
  'skillgraph.skills': 'Skills',
  'skillgraph.skillTitle': 'Skill title',
  'skillgraph.skillDescription': 'Description (optional)',
  'skillgraph.addSkill': 'Add skill',
  'skillgraph.saveSkill': 'Save',
  'skillgraph.editSkill': 'Edit',
  'skillgraph.cancel': 'Cancel',
  'skillgraph.deleteSkill': 'Delete',
  'skillgraph.noSkills': 'No skills in this subject yet.',
  'skillgraph.needsFirst': 'Needed first: {n, plural, one {# skill} other {# skills}}',
  'skillgraph.leadsTo': 'Leads to: {n, plural, one {# skill} other {# skills}}',
  'skillgraph.links': 'Links',
  'skillgraph.linkFrom': 'Needed first',
  'skillgraph.linkTo': 'Needed before',
  'skillgraph.addLink': 'Add link',
  'skillgraph.noLinks': 'No links yet.',
  'skillgraph.removeLink': 'Remove link',
  'skillgraph.linkRow': '{from} is needed before {to}',
  'skillgraph.redundant':
    'Skips a level: a longer path already joins these two, so this link adds nothing new',
  'skillgraph.redundantNote':
    'This is a note, not an error. You can keep it, and nothing is removed for you.',
  'skillgraph.deleteAsk': 'What should happen to the links of "{title}"?',
  'skillgraph.reconnect': 'Join its prerequisites to what it leads to',
  'skillgraph.remove': 'Remove its links',
  'skillgraph.counts':
    '{nodes, plural, one {# skill} other {# skills}}, {edges, plural, one {# link} other {# links}}',
  'skillgraph.loading': 'Loading',
  'skillgraph.failed': 'That did not work. Try again.',
  'skillgraph.refused.empty-title': 'Give the skill a title.',
  'skillgraph.refused.title-too-long': 'That title is too long.',
  'skillgraph.refused.description-too-long': 'That description is too long.',
  'skillgraph.refused.too-many-nodes': 'This subject has the most skills it can hold.',
  'skillgraph.refused.title-clash': 'Another skill in this subject already has that title.',
  'skillgraph.refused.empty-name': 'Give the subject a name.',
  'skillgraph.refused.name-too-long': 'That name is too long.',
  'skillgraph.refused.name-clash': 'You already have a subject with that name.',
  'skillgraph.refused.too-many-subjects': 'You have the most subjects you can keep.',
  'skillgraph.refused.self-edge': 'A skill cannot be needed before itself.',
  'skillgraph.refused.duplicate': 'That link is already there.',
  'skillgraph.refused.missing-node': 'One of those skills no longer exists.',
  'skillgraph.refused.too-many-edges': 'This subject has the most links it can hold.',
  'skillgraph.refused.cycle':
    'That link would make a loop: the second skill already leads back to the first.',
  'skillgraph.refused.subject-not-found': 'That subject is gone.',
  'skillgraph.refused.node-not-found': 'That skill is gone.',
  'skillgraph.refused.edge-not-found': 'That link is gone.',
} as const
