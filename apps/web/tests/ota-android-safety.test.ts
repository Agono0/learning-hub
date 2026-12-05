/**
 * Android side of OTA safety.
 *
 * On Android "reinstall" really does mean data loss: an APK that Android refuses to
 * install over the existing app (different applicationId, lower versionCode, different
 * signing key) leaves the user with an uninstall/reinstall. These are the invariants that
 * keep an Android update an in-place upgrade.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const repo = new URL('../../../', import.meta.url)
const read = (rel: string) => readFileSync(new URL(rel, repo), 'utf8')

const gradle = read('apps/native/src-tauri/gen/android/app/build.gradle.kts')
const updateRs = read('apps/native/src-tauri/src/update.rs')
/** Absent while the workflows are parked (CI paused); the check re-arms when they return. */
const maybeRead = (rel: string): string | null => {
  try {
    return read(rel)
  } catch {
    return null
  }
}
const nativeYml = maybeRead('.github/workflows/native.yml')
const nightlyYml = maybeRead('.github/workflows/nightly.yml')

describe('Android in-place upgrade contract', () => {
  it('keeps the applicationId, because a new id is a new app with no data', () => {
    expect(gradle).toContain('applicationId = "dev.learninghub.app"')
    expect(gradle).toContain('namespace = "dev.learninghub.app"')
  })

  it('takes versionCode from the generated properties, never a literal', () => {
    expect(gradle).toContain(
      'versionCode = tauriProperties.getProperty("tauri.android.versionCode", "1").toInt()',
    )
    // A hardcoded versionCode would freeze every build at one number and Android would
    // refuse the next APK as not-an-upgrade.
    expect(gradle).not.toMatch(/versionCode\s*=\s*\d+\s*$/m)
  })

  it('fails a release build without the real keystore instead of signing with a default', () => {
    // A publicly known or auto-generated key signs an APK Android will not install over
    // the released app, which is exactly the forced-reinstall path.
    expect(gradle).toContain('Release signing is not configured')
    expect(gradle).toContain('signingValue("KEYSTORE_PASSWORD").isNullOrEmpty()')
    expect(gradle).not.toMatch(/storePassword\s*=\s*"/)
    expect(gradle).not.toMatch(/keyPassword\s*=\s*"/)
  })

  it('enables both signature schemes so the APK verifies on old and new Android', () => {
    expect(gradle).toContain('enableV1Signing = true')
    expect(gradle).toContain('enableV2Signing = true')
    expect(gradle).toContain('minSdk = 26')
  })

  it('only downloads APKs into the reserved path inside the updates dir, verified by hash', () => {
    expect(updateRs).toContain('const APK_FILE_PREFIX: &str = "android-update-"')
    expect(updateRs).toContain('fn is_update_apk_path(')
    expect(updateRs).toContain('fn apk_is_verified(')
    // The downloader writes `<base>/android-update-<sha>.apk` directly inside the updates
    // dir, so a webview-supplied path can never place an installer elsewhere.
    expect(updateRs).toContain('p.parent() == Some(base)')
  })
})

describe('one shell version formula across channels', () => {
  it.skipIf(!nativeYml || !nightlyYml)(
    'native and nightly derive the version from the same UTC clock expression',
    () => {
      // Two channels order against each other by versionCode. If one formula changes alone,
      // `latest` and nightly can go backwards and Android refuses the newer shell as a
      // downgrade. Both must stay clock-based and UTC.
      expect(nativeYml).toContain('String(d.getUTCFullYear()).slice(2)')
      expect(nativeYml).toContain('(d.getUTCHours() * 60 + d.getUTCMinutes()) >> 1')
      expect(nativeYml).toContain('c.version = `0.1.${ymd * 1000 + tick}`')
      expect(nightlyYml).toContain(
        'SHELL_VERSION="0.1.$(( 10#$(date -u +%y%m%d) * 1000 + (10#$(date -u +%H) * 60 + 10#$(date -u +%M)) / 2 ))"',
      )
    },
  )
})
