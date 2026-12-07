#!/usr/bin/env node
// Config check for Android and iOS packaging (H16).
//
// Covers 25-platform-specific, recorded in docs/spec-inventory.md:
//   PLAT-230 Android signing and distribution (rules 1 and 3, acceptance "no keystore or password in the repo")
//   PLAT-231 iOS signing and distribution (rule 1: nothing signing-related committed)
//   PLAT-144..148 permission catalog vs. the Android manifest (gap report only)
//   PLAT-180 channel and PLAT-183 badge policy live in core; the native side is device work
//
// No dependencies. Reads files and `git ls-files`; never reads secret contents.
// Exit 1 on a hard failure (a rule break). Notes are printed and never fail the check:
// they are product or device decisions that a person must make.

import { existsSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8')

const TAURI_CONF = 'apps/native/src-tauri/tauri.conf.json'
const GRADLE = 'apps/native/src-tauri/gen/android/app/build.gradle.kts'
const MANIFEST = 'apps/native/src-tauri/gen/android/app/src/main/AndroidManifest.xml'
const MOBILE_CAP = 'apps/native/src-tauri/capabilities/mobile.json'
const GITIGNORE = '.gitignore'
const PERMISSION_CATALOG = 'packages/core/src/platform-permissions/index.ts'
const SIGNING_CATALOG = 'packages/core/src/platform-signing/index.ts'
const IOS_GEN = 'apps/native/src-tauri/gen/apple'

// Android permissions the manifest may declare, each with the reason recorded in the
// manifest comment. Adding one is a reviewed change here, not a silent edit.
const REVIEWED_ANDROID_PERMISSIONS = new Map([
  ['android.permission.INTERNET', 'app traffic (all modes)'],
  [
    'android.permission.REQUEST_INSTALL_PACKAGES',
    'sideload updates, O1-13: consent gate only, never silent install',
  ],
  ['android.permission.SYSTEM_ALERT_WINDOW', 'Max Focus overlay fallback, M2-13'],
  ['android.permission.PACKAGE_USAGE_STATS', 'Max Focus UsageStats backup detector, M2-13'],
  ['android.permission.FOREGROUND_SERVICE', 'Max Focus session service, M2-14'],
  ['android.permission.FOREGROUND_SERVICE_SPECIAL_USE', 'Max Focus session service, M2-14'],
  [
    'android.permission.POST_NOTIFICATIONS',
    'reminders and session notice (PLAT-181 governs the ask)',
  ],
  ['android.permission.RECEIVE_BOOT_COMPLETED', 'Max Focus relaunch after boot, M2-14'],
])

// Permissions that PLAT-144..148 catalog entries would need on Android. They are not
// declared yet, so the app cannot ask for them. Reported as a gap, not added here.
const CATALOG_ANDROID_PERMISSIONS = [
  ['camera', 'android.permission.CAMERA', 'PLAT-144'],
  ['microphone', 'android.permission.RECORD_AUDIO', 'PLAT-147'],
  ['nearby_devices', 'android.permission.BLUETOOTH_SCAN', 'PLAT-146'],
  ['photos', 'android.permission.READ_MEDIA_IMAGES', 'PLAT-148'],
]

const failures = []
const notes = []
const fail = (msg) => failures.push(msg)
const note = (msg) => notes.push(msg)

// 1. Identity: one identifier and one minimum SDK across Tauri config and Gradle.
const tauri = JSON.parse(read(TAURI_CONF))
const gradle = read(GRADLE)
const gradleAppId = /applicationId\s*=\s*"([^"]+)"/.exec(gradle)?.[1]
const gradleMinSdk = Number(/minSdk\s*=\s*(\d+)/.exec(gradle)?.[1] ?? NaN)
if (!gradleAppId) fail(`${GRADLE}: applicationId not found`)
if (tauri.identifier !== gradleAppId) {
  fail(`identifier mismatch: ${TAURI_CONF} has ${tauri.identifier}, Gradle has ${gradleAppId}`)
}
if (tauri.bundle?.android?.minSdkVersion !== gradleMinSdk) {
  fail(
    `minSdk mismatch: ${TAURI_CONF} has ${tauri.bundle?.android?.minSdkVersion}, Gradle has ${gradleMinSdk}`,
  )
}
// Notification channels (PLAT-180) need API 26; below that the channel calls do not exist.
if (!(gradleMinSdk >= 26))
  fail(`minSdk ${gradleMinSdk} is below 26, the notification-channel floor (PLAT-180)`)

// 2. Release signing (PLAT-230 rule 1): no literal secret, no debug key on release, loud failure.
if (/(storePassword|keyPassword)\s*=\s*"/.test(gradle)) {
  fail(
    `${GRADLE}: a signing password is written as a literal; read it from the environment instead`,
  )
}
if (/signingConfig\s*=\s*signingConfigs\.getByName\("debug"\)/.test(gradle)) {
  fail(`${GRADLE}: a release build is signed with the debug key (PLAT-230 rule 1)`)
}
if (!gradle.includes('Release signing is not configured')) {
  fail(
    `${GRADLE}: the loud release-signing failure message is missing; a release must fail without its keystore`,
  )
}

// 3. Keystore hygiene (PLAT-230 acceptance, PLAT-231 rule 1): ignored and never tracked.
const gitignore = read(GITIGNORE)
  .split('\n')
  .map((line) => line.trim())
for (const pattern of ['*.jks', '*.keystore', 'keystore.properties', '*.p12', '*.pfx']) {
  if (!gitignore.includes(pattern)) fail(`${GITIGNORE} does not ignore ${pattern}`)
}
let tracked = []
try {
  tracked = execFileSync('git', ['ls-files'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
    .split('\n')
    .filter(Boolean)
} catch {
  // A note never fails the gate, so a skipped check read as a pass. Not running is a failure.
  fail('git ls-files failed, so the tracked-file checks did not run')
}
const SIGNING_FILE = /\.(jks|keystore|p12|pfx)$|(^|\/)(keystore|key)\.properties$/
for (const file of tracked.filter((f) => SIGNING_FILE.test(f))) {
  fail(`signing material is tracked by git: ${file}`)
}
// Tauri updater keys: only the public half may be tracked.
for (const file of tracked.filter((f) => f.startsWith('apps/native/src-tauri/keys/'))) {
  if (!file.endsWith('.pub')) fail(`updater private key material is tracked by git: ${file}`)
}

// 4. Manifest permissions must be on the reviewed list.
const manifest = read(MANIFEST)
const declared = [...manifest.matchAll(/<uses-permission\s+android:name="([^"]+)"/g)].map(
  (m) => m[1],
)
for (const perm of declared) {
  if (!REVIEWED_ANDROID_PERMISSIONS.has(perm)) {
    fail(
      `${MANIFEST} declares ${perm}, which is not on the reviewed list in scripts/check-platform-mobile.mjs`,
    )
  }
}
for (const [id, perm, rule] of CATALOG_ANDROID_PERMISSIONS) {
  if (!declared.includes(perm)) {
    note(
      `${rule}: catalog permission "${id}" needs ${perm}, which the manifest does not declare; the feature cannot ask until a product decision adds it`,
    )
  }
}
const SENSITIVE_DECISIONS = [
  'SYSTEM_ALERT_WINDOW',
  'PACKAGE_USAGE_STATS',
  'REQUEST_INSTALL_PACKAGES',
]
for (const name of SENSITIVE_DECISIONS) {
  if (declared.includes(`android.permission.${name}`)) {
    note(
      `${name} is declared; a Play-policy review is needed before a Play release (not decided here)`,
    )
  }
}

// 5. The catalogs this check reasons about must still exist and say what it expects.
const permissionCatalog = read(PERMISSION_CATALOG)
for (const [id] of CATALOG_ANDROID_PERMISSIONS) {
  if (!permissionCatalog.includes(`'${id}'`))
    fail(`${PERMISSION_CATALOG} no longer lists permission id '${id}'`)
}
const signingCatalog = read(SIGNING_CATALOG)
if (!/export function debugKeystoreShipped\(\): false/.test(signingCatalog)) {
  fail(`${SIGNING_CATALOG}: debugKeystoreShipped is expected to return false`)
}
if (!/export function iosAdHocChannel\(\): false/.test(signingCatalog)) {
  fail(`${SIGNING_CATALOG}: iosAdHocChannel is expected to return false (PLAT-231 rule 2)`)
}

// 6. Mobile capability must cover both mobile platforms.
const mobile = JSON.parse(read(MOBILE_CAP))
for (const platform of ['android', 'iOS']) {
  if (!mobile.platforms?.includes(platform))
    fail(`${MOBILE_CAP} does not list the ${platform} platform`)
}

// 7. iOS is not generated yet: say so, do not fail.
if (!existsSync(path.join(ROOT, IOS_GEN))) {
  note(
    'iOS project is not generated (no gen/apple). PLAT-231 signing, TestFlight and PLAT-020 entitlements need a Mac and a device',
  )
}

for (const line of notes) console.log(`note: ${line}`)
if (failures.length > 0) {
  for (const line of failures) console.error(`FAIL: ${line}`)
  console.error(`check-platform-mobile: ${failures.length} failure(s)`)
  process.exit(1)
}
console.log(
  `check-platform-mobile: ok (${declared.length} manifest permissions reviewed, ${notes.length} notes)`,
)
