/**
 * Message keys owned by slice S4 for the chrome of the pages that mount a studio: headers the
 * page paints itself, callouts, empty states, dialogs and control labels. Page titles and subtitles
 * stay in `s4-page-titles`; everything else a page.tsx prints belongs here, in both locales.
 */
export const en: Record<string, string> = {
  's4.page.palace-3d.viewMode.label':
    'Palace view mode',
  's4.page.palace-3d.viewMode.studio':
    'Studio Workbench',
  's4.page.palace-3d.viewMode.classic':
    'Classic Walker',
  's4.page.palace-3d.placeholder':
    'Showing the palace list from your last visit while it refreshes.',
  's4.page.palace-3d.loadError.title':
    'Could not load your palaces',
  's4.page.palace-3d.loadError.retry':
    'Try again',
  's4.page.palace-3d.empty.title':
    'No memory palaces yet',
  's4.page.palace-3d.empty.action':
    'Build a palace',
  's4.page.palace-3d.empty.body':
    'Create a palace and place a few loci in it — then walk it here in 3D.',
  's4.page.palace-3d.palace.label':
    'Palace',
  's4.page.palace-3d.roomStyle.label':
    'Room style',
  's4.page.palace-3d.roomStyle.roman_villa':
    'Roman villa',
  's4.page.palace-3d.roomStyle.modern_gallery':
    'Modern gallery',
  's4.page.palace-3d.roomStyle.cyber_sanctum':
    'Cyber sanctum',
  's4.page.palace-3d.roomStyle.renaissance_library':
    'Renaissance library',
  's4.page.palace-3d.roomStyle.zen_monastery':
    'Zen monastery',
  's4.page.palace-3d.save.action':
    'Save layout',
  's4.page.palace-3d.save.error.title':
    'Layout not saved',
  's4.page.palace-3d.save.success':
    'Layout saved (including your current position as the start).',
  's4.page.palace-3d.save.preview':
    'Preview — not saved yet.',
  's4.page.palace-3d.sceneError.title':
    'Could not load this palace',
  's4.page.palace-3d.controls.aria':
    'Movement controls',
  's4.page.palace-3d.controls.turnLeft':
    'Turn left (Q)',
  's4.page.palace-3d.controls.forward':
    'Step forward (W)',
  's4.page.palace-3d.controls.turnRight':
    'Turn right (E)',
  's4.page.palace-3d.controls.left':
    'Step left (A)',
  's4.page.palace-3d.controls.back':
    'Step back (S)',
  's4.page.palace-3d.controls.right':
    'Step right (D)',
  's4.page.palace-3d.noLoci.title':
    'This palace has no loci yet',
  's4.page.palace-3d.noLoci.bodyBefore':
    'Add places to it on the',
  's4.page.palace-3d.noLoci.bodyLink':
    'Palace',
  's4.page.palace-3d.noLoci.bodyAfter':
    'page.',
  's4.page.palace-3d.loci.title':
    'Loci',
  's4.page.palace-3d.loci.linkedCard':
    'Linked card #{id}',
  's4.page.palace-3d.loci.noCard':
    'No card linked',
  's4.page.mindmap.title':
    'Mind Maps',
  's4.page.mindmap.subtitle':
    'Visualize concept structures, explore knowledge hierarchies, and generate flashcards directly into your review queue.',
  's4.page.mindmap.mode.studio':
    'Interactive Studio',
  's4.page.mindmap.mode.classic':
    'Classic Editor',
  's4.page.mindmap.list.empty':
    'No saved mind maps yet.',
  's4.page.mindmap.list.delete':
    'Delete map',
  's4.page.mindmap.editor.titlePlaceholder':
    'Mind map title…',
  's4.page.mindmap.export.title':
    'Generate Flashcards',
  's4.page.mindmap.export.description':
    'Extract high-yield definition cards and subtopic recall cards directly into one of your spaced repetition decks.',
  's4.page.mindmap.export.deckLabel':
    'Select target deck:',
  's4.page.mindmap.export.deckPlaceholder':
    '-- Choose deck --',
  's4.page.mindmap.export.deckOption':
    '{name} ({n, plural, one {# card} other {# cards}})',
  's4.page.mindmap.export.close':
    'Close',
  's4.page.mindmap.export.pending':
    'Generating…',
  's4.page.mindmap.export.action':
    'Generate Cards',
  's4.page.mindmap.export.created':
    'Created {n, plural, one {# flashcard} other {# flashcards}} in your deck',
  's4.page.mindmap.export.createdSkipped':
    ' ({n, plural, one {# card} other {# cards}} already in this deck were kept as-is)',
  's4.page.mindmap.export.none':
    'No new cards — all {n, plural, one {# card} other {# cards}} are already in this deck.',
  's4.page.mindmap.delete.title':
    'Delete this mind map?',
  's4.page.mindmap.delete.body':
    'The map and its nodes are permanently removed. This cannot be undone.',
  's4.page.mindmap.delete.cancel':
    'Keep map',
  's4.page.mindmap.delete.confirm':
    'Delete map',
  's4.page.sleep-tmr.title':
    'Sleep Replay (TMR)',
  's4.page.sleep-tmr.subtitle':
    'Soft audio cues paired with today\'s cards, replayed during sleep to support overnight consolidation.',
  's4.page.sleep-tmr.night.heading':
    'Sleep replay running',
  's4.page.sleep-tmr.night.body':
    'Soft cues every 20–40 seconds. Keep this screen open.',
  's4.page.sleep-tmr.night.cuesPlayed':
    'cues played tonight',
  's4.page.sleep-tmr.night.cue':
    'cue ({n} Hz)',
  's4.page.sleep-tmr.night.exit':
    'Wake up / exit',
  's4.page.sleep-tmr.plan.basis':
    'This plan is built on defaults, not on measurements of tonight: difficulty 0.5 for every card, a {hours}-hour night from the plan\'s default 23:00–07:00 profile, and a {dba} dBA ceiling from the sleep profile until you move it in the panel.',
  's4.page.sleep-tmr.volume.title':
    'Set a safe volume first',
  's4.page.sleep-tmr.volume.body':
    'Press Preview on a cue and lower your device volume until it is barely audible. The app cannot measure loudness — your device volume sets it. Evidence for sleep cueing comes from lab studies (Rasch & Born 2007); treat it as a small bonus, not a substitute for review.',
  's4.page.sleep-tmr.queue.title':
    'Tonight\'s queue',
  's4.page.sleep-tmr.queue.none':
    'No reviews in the last 24 hours to queue.',
  's4.page.sleep-tmr.queue.error':
    'Could not queue reviews — try again.',
  's4.page.sleep-tmr.loadError.title':
    'Could not load cues',
  's4.page.sleep-tmr.loadError.retry':
    'Try again',
  's4.page.sleep-tmr.empty.title':
    'Nothing queued yet',
  's4.page.sleep-tmr.empty.body':
    'Finish a commute audio session, or press “Queue today’s reviews” after studying.',
  's4.page.sleep-tmr.unsaved.title':
    '{n, plural, one {# played cue was not saved} other {# played cues were not saved}}',
  's4.page.sleep-tmr.unsaved.body':
    'Tonight\'s cue history is short until these are recorded.',
  's4.page.sleep-tmr.unsaved.retry':
    'Save them again',
}
