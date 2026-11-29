/**
 * Stored loudness baselines for the AMB-2405 regression check.
 * Each value is the peak and RMS of one generator alone at full volume,
 * master maximum, intensity 1, rendered offline for 3 s at 16 kHz with seed 1.
 * The test fails when a generator gets more than 1 dB louder than this.
 * When a sound is added or made quieter on purpose, update its line here.
 */
export const VOLUME_BASELINES: Record<string, { peak: number; rms: number }> = {
  white_noise: { peak: 0.46375, rms: 0.20186 },
  pink_noise: { peak: 0.51019, rms: 0.12351 },
  brown_noise: { peak: 0.42251, rms: 0.09906 },
  rain_ambience: { peak: 0.58224, rms: 0.12344 },
  rain_on_window: { peak: 0.39449, rms: 0.04488 },
  thunder_storm: { peak: 0.51389, rms: 0.1325 },
  waves: { peak: 0.47968, rms: 0.08632 },
  wind: { peak: 0.46051, rms: 0.09479 },
  fireplace: { peak: 0.5801, rms: 0.08922 },
  campfire: { peak: 0.58245, rms: 0.07806 },
  cafe_ambience: { peak: 0.32007, rms: 0.0641 },
  library_hum: { peak: 0.19891, rms: 0.07059 },
  night_forest: { peak: 0.24846, rms: 0.05123 },
  birds: { peak: 0.24835, rms: 0.03013 },
  crickets: { peak: 0.34999, rms: 0.09841 },
  wind_chimes: { peak: 0.25283, rms: 0.07879 },
  keyboard_typing: { peak: 0.27416, rms: 0.01282 },
  pages_turning: { peak: 0.24059, rms: 0.02179 },
  singing_bowl: { peak: 0.53768, rms: 0.15441 },
  distant_train: { peak: 0.37243, rms: 0.10107 },
  gamma_focus_40hz: { peak: 0.06719, rms: 0.04751 },
  alpha_flow_10hz: { peak: 0.06719, rms: 0.04751 },
  theta_meditation_6hz: { peak: 0.06719, rms: 0.04751 },
}
