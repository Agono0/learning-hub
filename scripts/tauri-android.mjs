#!/usr/bin/env node
/**
 * `tauri android …` with a correctly prepared environment, so Android builds
 * work the same on every machine without hand-set env vars:
 *
 * - JAVA_HOME: Gradle's Groovy cannot parse class files from very new JDKs
 *   (e.g. JDK 27 → "Unsupported class file major version 71"). Uses
 *   ANDROID_JAVA_HOME if set, else Android Studio's bundled JBR, else the
 *   current JAVA_HOME.
 * - NDK_HOME: the newest NDK under $ANDROID_HOME/ndk when not set.
 * - KEYSTORE: decodes ANDROID_KEYSTORE_BASE64 or generates release.keystore.
 * - POST-BUILD: creates the canonical APK for the ABI this run built
 *   (Learning-HUB-arm64-v8a.apk, …) and only for an APK that actually carries
 *   lib/<abi>/*.so. Gradle's ABI splits emit one APK per ABI whether or not
 *   that ABI has native code, so a single-target build leaves ~2 MB hollow
 *   APKs beside the real one; naming those canonically is how a build that
 *   worked shipped an APK that installs and then cannot load the shell.
 *   Publishing is the workflow's job, not this script's — see native.yml's
 *   `publish` job for why (one job per ABI uploading the whole set let the last
 *   job to finish overwrite the other ABIs' APKs, 2026-12-07).
 *
 *   node scripts/tauri-android.mjs dev            (device/emulator, hot reload)
 *   node scripts/tauri-android.mjs build --apk    (release APK)
 *   node scripts/tauri-android.mjs verify --abi arm64-v8a <apk>
 *                                                 (exit 1 unless the APK
 *                                                 carries lib/<abi>/*.so)
 */
import { spawn } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const env = { ...process.env }

/** The ABIs this repo publishes an APK for, in release order. */
const PUBLISHED_ABIS = ['arm64-v8a', 'armeabi-v7a', 'x86_64']

/** Tauri/rust target name → the Android ABI that target's code goes into. */
const ABI_BY_TARGET = {
  aarch64: 'arm64-v8a',
  armv7: 'armeabi-v7a',
  i686: 'x86',
  x86_64: 'x86_64',
}

/** The release asset name for one ABI. */
function canonicalApkName(abi) {
  return `Learning-HUB-${abi}.apk`
}

/**
 * Every entry name inside a zip, read from its central directory.
 *
 * An APK is a zip, and the question this answers — does this APK carry native
 * code for its ABI — has to be answered the same way on every runner and on a
 * developer's machine, so it is parsed here rather than shelling out to unzip.
 */
function zipEntryNames(file) {
  const buf = readFileSync(file)
  const END_OF_CENTRAL_DIRECTORY = 0x06054b50
  const minimum = Math.max(0, buf.length - 22 - 0xffff)
  let eocd = -1
  for (let i = buf.length - 22; i >= minimum; i -= 1) {
    if (buf.readUInt32LE(i) === END_OF_CENTRAL_DIRECTORY) {
      eocd = i
      break
    }
  }
  if (eocd < 0) {
    throw new Error(`${file} is not a zip (no end-of-central-directory record)`)
  }
  const count = buf.readUInt16LE(eocd + 10)
  let offset = buf.readUInt32LE(eocd + 16)
  if (count === 0xffff || offset === 0xffffffff) {
    throw new Error(`${file} is a zip64 archive, which this check does not read`)
  }
  const names = []
  for (let i = 0; i < count; i += 1) {
    if (buf.readUInt32LE(offset) !== 0x02014b50) {
      throw new Error(`${file}: central directory entry ${i} is malformed`)
    }
    const nameLength = buf.readUInt16LE(offset + 28)
    const extraLength = buf.readUInt16LE(offset + 30)
    const commentLength = buf.readUInt16LE(offset + 32)
    names.push(buf.toString('utf8', offset + 46, offset + 46 + nameLength))
    offset += 46 + nameLength + extraLength + commentLength
  }
  return names
}

/** The `.so` files an APK carries for one ABI (lib/arm64-v8a/liblearning_hub_lib.so, …). */
function nativeLibsIn(file, abi) {
  return zipEntryNames(file).filter(
    (name) => name.startsWith(`lib/${abi}/`) && name.endsWith('.so'),
  )
}

/** The ABI a Gradle split APK is named for, or null when its name carries none. */
function abiFromApkName(file) {
  const name = file.split(/[\\/]/).pop() || ''
  if (name.startsWith('Learning-HUB-')) return null
  return PUBLISHED_ABIS.find((abi) => name.includes(abi)) ?? null
}

/** The ABI this run built: the workflow's LH_ANDROID_ABI, else the ABI of its --target. */
function builtAbi(args) {
  if (env.LH_ANDROID_ABI) return env.LH_ANDROID_ABI
  const targets = []
  args.forEach((arg, index) => {
    if (arg === '--target') targets.push(args[index + 1])
    else if (arg.startsWith('--target=')) targets.push(arg.slice('--target='.length))
  })
  return targets.map((target) => ABI_BY_TARGET[target]).find(Boolean) ?? null
}

// `verify` mode: the publish job re-checks each downloaded APK with the same
// rule the build applied, so a hollow APK cannot reach a release through a
// stale or hand-made artifact either.
const cliArgs = process.argv.slice(2)
if (cliArgs[0] === 'verify') {
  const rest = cliArgs.slice(1)
  const abiIndex = rest.indexOf('--abi')
  const abi = abiIndex === -1 ? null : rest[abiIndex + 1]
  const file = rest.find((_, index) => index !== abiIndex && index !== abiIndex + 1)
  if (!abi || !file || !existsSync(file)) {
    console.error('usage: node scripts/tauri-android.mjs verify --abi <abi> <apk>')
    process.exit(2)
  }
  try {
    const libs = nativeLibsIn(file, abi)
    if (libs.length === 0) {
      console.error(`[tauri-android] ${file} carries no lib/${abi}/*.so — refusing a hollow APK`)
      process.exit(1)
    }
    console.log(`[tauri-android] ${file} carries ${libs.length} lib/${abi}/*.so`)
    process.exit(0)
  } catch (err) {
    console.error(`[tauri-android] ${file} could not be read as an APK: ${err.message}`)
    process.exit(1)
  }
}

const sdk =
  env.ANDROID_HOME ||
  env.ANDROID_SDK_ROOT ||
  (env.LOCALAPPDATA && join(env.LOCALAPPDATA, 'Android', 'Sdk'))
if (sdk && existsSync(sdk)) env.ANDROID_HOME = sdk

if (!env.NDK_HOME && sdk && existsSync(join(sdk, 'ndk'))) {
  const versions = readdirSync(join(sdk, 'ndk')).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  )
  if (versions.length) env.NDK_HOME = join(sdk, 'ndk', versions.at(-1))
}

const jbrCandidates = [
  env.ANDROID_JAVA_HOME,
  'D:\\AndroidStudio\\jbr',
  'C:\\Program Files\\Android\\Android Studio\\jbr',
  env.LOCALAPPDATA && join(env.LOCALAPPDATA, 'Programs', 'Android Studio', 'jbr'),
  '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
  '/opt/android-studio/jbr',
].filter(Boolean)
const jbr = jbrCandidates.find((p) =>
  existsSync(join(p, 'bin', process.platform === 'win32' ? 'java.exe' : 'java')),
)
if (jbr) env.JAVA_HOME = jbr

const androidAppDir = join(root, 'apps/native/src-tauri/gen/android/app')
const defaultKeystore = join(androidAppDir, 'release.keystore')

if (!env.KEYSTORE_FILE || !existsSync(env.KEYSTORE_FILE)) {
  if (env.ANDROID_KEYSTORE_BASE64) {
    try {
      writeFileSync(defaultKeystore, Buffer.from(env.ANDROID_KEYSTORE_BASE64, 'base64'))
      env.KEYSTORE_FILE = defaultKeystore
      console.log(`[tauri-android] decoded release keystore to ${defaultKeystore}`)
    } catch (err) {
      console.warn('[tauri-android] failed to decode ANDROID_KEYSTORE_BASE64:', err)
    }
  } else if (!existsSync(defaultKeystore)) {
    // Never auto-generate a keystore or default its password: a release APK signed
    // with a throwaway or publicly known key cannot update an installed app. Debug
    // builds do not need it; a release build fails in gradle with a clear message.
    console.warn(
      '[tauri-android] no release keystore (set ANDROID_KEYSTORE_BASE64 or KEYSTORE_FILE); release builds will fail',
    )
  }

  if (existsSync(defaultKeystore)) {
    env.KEYSTORE_FILE = defaultKeystore
    env.KEY_ALIAS = env.KEY_ALIAS || 'learninghub'
  }
}

console.log(
  `[tauri-android] ANDROID_HOME=${env.ANDROID_HOME ?? '?'} NDK_HOME=${env.NDK_HOME ?? '?'} JAVA_HOME=${env.JAVA_HOME ?? '?'} KEYSTORE_FILE=${env.KEYSTORE_FILE ?? 'none'}`,
)

const child = spawn('npx', ['tauri', 'android', ...process.argv.slice(2)], {
  cwd: join(root, 'apps/native'),
  env,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})

child.on('exit', (code) => {
  if (code !== 0) {
    process.exit(code ?? 1)
  }

  const isBuild = process.argv.includes('build')
  if (!isBuild) {
    process.exit(0)
  }

  try {
    const apkDir = join(root, 'apps/native/src-tauri/gen/android/app/build/outputs/apk')
    if (!existsSync(apkDir)) {
      console.error(`[tauri-android] the build produced no APK output directory at ${apkDir}`)
      process.exit(1)
    }

    const findApks = (dir) => {
      let results = []
      if (!existsSync(dir)) return results
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name)
        if (entry.isDirectory()) {
          results = results.concat(findApks(full))
        } else if (entry.name.endsWith('.apk')) {
          results.push(full)
        }
      }
      return results
    }

    const apkFiles = findApks(apkDir)
    console.log(`[tauri-android] found ${apkFiles.length} generated APKs:`)

    // One canonical APK per ABI, and only for an APK that carries that ABI's
    // native code. A Gradle ABI split is written for every ABI in `splits.abi`
    // whether or not the build compiled it, so the other splits here are ~2 MB
    // shells with no lib/ at all. Copying those to a canonical name is how a
    // release ended up advertising a 1.97 MB "APK" for arm64 that cannot load
    // the shell (2026-11-29, and again 2026-12-07 via a last-writer-wins
    // upload). The name is the claim; the lib/ directory is the evidence.
    const canonical = new Map()
    for (const apk of apkFiles) {
      console.log(` - ${apk}`)
      const abi = abiFromApkName(apk)
      if (!abi) {
        console.log('   (no ABI in the name — not a per-ABI APK, left alone)')
        continue
      }
      let libs
      try {
        libs = nativeLibsIn(apk, abi)
      } catch (err) {
        console.log(`   (unreadable as an APK: ${err.message})`)
        continue
      }
      if (libs.length === 0) {
        console.log(`   (no lib/${abi}/*.so — an ABI this build did not compile)`)
        continue
      }
      const dest = join(apkDir, canonicalApkName(abi))
      copyFileSync(apk, dest)
      canonical.set(abi, dest)
      console.log(`   → ${dest} (${libs.length} lib/${abi}/*.so)`)
    }

    const built = builtAbi(process.argv.slice(2))
    if (!built) {
      console.warn(
        '[tauri-android] cannot tell which ABI this run built (no LH_ANDROID_ABI, no --target); the per-ABI check did not run',
      )
    } else if (!canonical.has(built)) {
      console.error(
        `[tauri-android] this build produced no APK carrying lib/${built}/*.so — refusing to hand off a hollow APK`,
      )
      process.exit(1)
    } else {
      console.log(`[tauri-android] APK for ${built}: ${canonical.get(built)}`)
    }

    if (canonical.size > 0) {
      console.log('[tauri-android] canonical APKs for this run:')
      for (const [abi, file] of canonical) console.log(` * ${abi}: ${file}`)
    }

    // Publishing lives in the workflow's `publish` job, not here. Each job used
    // to upload every canonical name it could see with --clobber, so the last
    // job to finish replaced the other ABIs' APKs with its own (2026-12-07).
  } catch (postErr) {
    console.error('[tauri-android] post-build processing failed:', postErr)
    process.exit(1)
  }

  process.exit(0)
})
