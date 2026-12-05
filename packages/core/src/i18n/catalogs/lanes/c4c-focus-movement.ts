/**
 * Message keys owned by the movement prompt unit (spec 08 file 25, AMB-2502): the opt-in switch
 * and the twenty prompts with their seated alternatives. Add this lane's keys here, in both
 * locales, and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 *
 * The prompt sentences are written, not translated: the Arabic is its own calm sentence for the
 * same small action, not a word for word copy of the English (AMB-2502, Arabic and RTL). Neither
 * locale names a health outcome or assumes the person can stand (movement.ts rules 4 and 5), which
 * tests/focus-movement-copy.test.ts checks against the prohibited terms list.
 */
export const en: Record<string, string> = {
  'c4c.movement.toggle': 'Movement prompts on breaks',
  'c4c.movement.toggleOn': 'One short sentence in each break, with a seated option.',
  'c4c.movement.toggleOff': 'Off. A break shows only its timer.',
  'c4c.movement.seatedLabel': 'Seated option',

  'c4c.movement.p1': 'Stand up and let your arms hang by your sides for a moment.',
  'c4c.movement.p1.seated': 'Sit back and let your arms rest in your lap for a moment.',
  'c4c.movement.p2': 'Walk to the window and look at something far away.',
  'c4c.movement.p2.seated': 'Look across the room and rest your eyes on something far away.',
  'c4c.movement.p3': 'Roll your shoulders slowly, one at a time.',
  'c4c.movement.p3.seated': 'Roll your shoulders slowly where you sit.',
  'c4c.movement.p4': 'Step outside for a minute of fresh air.',
  'c4c.movement.p4.seated': 'Take a minute of fresh air where you sit.',
  'c4c.movement.p5': 'Stand up and take three slow breaths.',
  'c4c.movement.p5.seated': 'Take three slow breaths without leaving your chair.',
  'c4c.movement.p6': 'Reach your arms above your head and stretch tall.',
  'c4c.movement.p6.seated': 'Reach one arm across your body and hold it gently.',
  'c4c.movement.p7': 'Walk to the far side of the room and back.',
  'c4c.movement.p7.seated': 'Turn your chair to face a different part of the room.',
  'c4c.movement.p8': 'Fill a glass of water and drink it slowly.',
  'c4c.movement.p8.seated': 'Take a slow drink of water.',
  'c4c.movement.p9': 'Rest your eyes on the wall for twenty seconds.',
  'c4c.movement.p9.seated': 'Close your eyes for twenty seconds.',
  'c4c.movement.p10': 'Stand and shift from one foot to the other a few times.',
  'c4c.movement.p10.seated': 'Move your feet up and down on the floor a few times.',
  'c4c.movement.p11': 'Turn your head slowly to look over one shoulder, then the other.',
  'c4c.movement.p11.seated':
    'Look slowly over one shoulder, then the other, without turning your chair.',
  'c4c.movement.p12': 'Open and close your hands a few times.',
  'c4c.movement.p12.seated':
    'Open and close your hands a few times, then let them rest on your lap.',
  'c4c.movement.p13': 'Walk a slow lap around the room.',
  'c4c.movement.p13.seated': 'Trace a slow circle on the floor with your foot.',
  'c4c.movement.p14': 'Stand up and let your shoulders drop away from your ears.',
  'c4c.movement.p14.seated': 'Let your shoulders drop away from your ears where you sit.',
  'c4c.movement.p15': 'Step away from the screen and look out of the window.',
  'c4c.movement.p15.seated': 'Look away from the screen and out of the window.',
  'c4c.movement.p16': 'Walk slowly to the kitchen and back.',
  'c4c.movement.p16.seated': 'Take one slow breath and let your gaze move around the room.',
  'c4c.movement.p17': 'Stand for a moment and let your arms move loosely.',
  'c4c.movement.p17.seated': 'Let your arms move loosely at your sides.',
  'c4c.movement.p18': 'Point your toes and flex your feet a few times.',
  'c4c.movement.p18.seated': 'Point your toes and flex your feet a few times where you sit.',
  'c4c.movement.p19': 'Look up from the screen and follow the ceiling line across the room.',
  'c4c.movement.p19.seated': 'Follow the ceiling line across the room with your eyes.',
  'c4c.movement.p20': 'Stand and take a few steps on the spot.',
  'c4c.movement.p20.seated': 'Tap your feet on the floor a few times.',
}
