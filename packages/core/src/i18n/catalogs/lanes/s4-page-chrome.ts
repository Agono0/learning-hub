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
}
