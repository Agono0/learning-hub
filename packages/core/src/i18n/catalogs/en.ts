/**
 * English message catalog. Keys for ambient audio, mixer UI, tonal safety
 * disclosure and the settings sections. Arabic: ./ar.ts. Every registry
 * label and generator name resolves here; a missing key is a build failure
 * (see tests/i18n-catalog.test.ts).
 */
export const en: Record<string, string> = {
  // Sound names
  'audio.sound.white_noise.name': 'White noise',
  'audio.sound.white_noise.description': 'Sharp, even masking for sudden noises.',
  'audio.sound.pink_noise.name': 'Pink noise',
  'audio.sound.pink_noise.description': 'Balanced masking for speech and office chatter.',
  'audio.sound.brown_noise.name': 'Brown noise',
  'audio.sound.brown_noise.description': 'Deep rumble like a distant waterfall.',
  'audio.sound.rain_ambience.name': 'Rain',
  'audio.sound.rain_ambience.description': 'Soft steady rainfall.',
  'audio.sound.rain_on_window.name': 'Rain on window',
  'audio.sound.rain_on_window.description': 'Droplets tapping on glass.',
  'audio.sound.thunder_storm.name': 'Thunderstorm',
  'audio.sound.thunder_storm.description': 'Distant rolling thunder over rain.',
  'audio.sound.waves.name': 'Waves',
  'audio.sound.waves.description': 'Slow surf swelling and receding.',
  'audio.sound.wind.name': 'Wind',
  'audio.sound.wind.description': 'Soft gusting wind.',
  'audio.sound.fireplace.name': 'Fireplace',
  'audio.sound.fireplace.description': 'Warm crackling hearth.',
  'audio.sound.campfire.name': 'Campfire',
  'audio.sound.campfire.description': 'Gentle outdoor fire.',
  'audio.sound.cafe_ambience.name': 'Coffeehouse',
  'audio.sound.cafe_ambience.description': 'Quiet cafe murmur.',
  'audio.sound.library_hum.name': 'Library hum',
  'audio.sound.library_hum.description': 'Still room with a faint mains hum.',
  'audio.sound.night_forest.name': 'Night forest',
  'audio.sound.night_forest.description': 'Crickets and a distant owl.',
  'audio.sound.birds.name': 'Birds',
  'audio.sound.birds.description': 'Morning birdsong clusters.',
  'audio.sound.crickets.name': 'Crickets',
  'audio.sound.crickets.description': 'Steady evening crickets.',
  'audio.sound.wind_chimes.name': 'Wind chimes',
  'audio.sound.wind_chimes.description': 'Occasional soft chimes.',
  'audio.sound.keyboard_typing.name': 'Keyboard typing',
  'audio.sound.keyboard_typing.description': 'Productive typing nearby.',
  'audio.sound.pages_turning.name': 'Pages turning',
  'audio.sound.pages_turning.description': 'Slow page turns while reading.',
  'audio.sound.distant_train.name': 'Distant train',
  'audio.sound.distant_train.description': 'Low rumble with rhythmic clacks.',
  'audio.sound.gamma_focus_40hz.name': '40 Hz focus',
  'audio.sound.gamma_focus_40hz.description': 'Binaural beat for alert focus.',
  'audio.sound.alpha_flow_10hz.name': '10 Hz alpha',
  'audio.sound.alpha_flow_10hz.description': 'Calm, relaxed alertness.',
  'audio.sound.theta_meditation_6hz.name': '6 Hz theta',
  'audio.sound.theta_meditation_6hz.description': 'Deep relaxation beat.',

  // Tonal safety disclosure (AMB-105; no health claims)
  'audio.tonal.effect':
    'Binaural beats play slightly different tones in each ear and some people use them while focusing or relaxing.',
  'audio.tonal.notMedical':
    'This is not a medical treatment and does not diagnose or cure anything.',
  'audio.tonal.headphones': 'Headphones are needed for the binaural effect.',
  'audio.tonal.headphonesRecommended': 'Headphones recommended',

  // Mixer UI
  'audio.mixer.title': 'Sound mixer',
  'audio.mixer.master': 'Master volume',
  'audio.mixer.resetAll': 'Reset all',
  'audio.mixer.addSound': 'Add a sound',
  'audio.mixer.replacePrompt':
    'The mixer plays up to {max} sounds at once. Which sound should {incoming} replace?',
  'audio.mixer.unavailable': 'Unavailable: {reason}',
  'audio.mixer.preset.save': 'Save current as preset',
  'audio.mixer.preset.manage': 'Manage presets',
  'audio.mixer.preset.search': 'Search presets',
  'audio.mixer.loweredForTonal': 'Master volume was lowered to 70% while a tonal channel plays.',
  'audio.mixer.saveAsScene': 'Save as scene',
  'audio.mixer.sceneNamePlaceholder': 'Scene name',
  'audio.mixer.sceneSaved': 'Scene saved.',
  'audio.mixer.sceneSaveFailed': 'Could not save the scene.',

  // Picker family group labels
  'audio.family.noise': 'Noise',
  'audio.family.weather': 'Weather',
  'audio.family.place': 'Places',
  'audio.family.tonal': 'Tonal focus',

  // Settings sections (SET-001)
  'settings.section.account': 'Account',
  'settings.section.appearance': 'Appearance',
  'settings.section.language': 'Language and region',
  'settings.section.study': 'Study',
  'settings.section.notifications': 'Notifications',
  'settings.section.sync': 'Sync and backup',
  'settings.section.integrations': 'Integrations',
  'settings.section.ai': 'AI',
  'settings.section.privacy': 'Privacy',
  'settings.section.advanced': 'Advanced',
  'settings.search.placeholder': 'Search settings',
  'settings.search.empty': 'No setting named “{query}”',
  'settings.deviceOnly': 'This device only',
  'settings.reset.row': 'Reset to default',
  'settings.reset.section': 'Reset this section',
  'settings.reset.undo': 'Undo',

  // Ambient + audio settings labels
  'settings.ambient.onlineScenes.label': 'Online scenes',
  'settings.ambient.onlineScenes.description':
    'Allow video backgrounds. The video host receives your IP address while a video plays.',
  'settings.ambient.backgroundAudio.label': 'Keep audio playing in background',
  'settings.ambient.backgroundAudio.description': 'Continue the mixer when the tab is hidden.',
  'settings.ambient.ducking.label': 'Lower sounds while the app speaks',
  'settings.ambient.ducking.description': 'If off, spoken cues may be hard to hear over the mixer.',
  'settings.ambient.masterCap.label': 'Volume limit',
  'settings.ambient.masterCap.description':
    'Audio starts at your last volume, capped to this level.',
  'settings.language.locale.label': 'Language',
  'settings.language.locale.description': 'Interface language. Direction follows the language.',
  'settings.language.calendar.label': 'Calendar',
  'settings.language.calendar.description': 'Calendar used for dates and stats.',
  'settings.language.direction.label': 'Layout direction',
  'settings.language.direction.description': 'Auto follows the language; override needs a reload.',
  'audio.sound.singing_bowl.name': 'Singing bowl',
  'audio.sound.singing_bowl.description': 'A slow struck tone with beating partials.',
}
