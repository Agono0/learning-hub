# 22.49 Android build and release script

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `scripts/tauri-android.mjs` (213 lines, read in full). The script was not run, no workflow that calls it was read in this pass, and no test was read. Findings: a failed release upload or a post build error still exits with code zero, so a release job can pass with no APK published; the diff and sign steps are not here; a personal drive path is hard coded in the Java search list; the keystore file is written inside the source tree, and an ignore rule for it was not checked; the upload uses clobber, so the latest release assets are replaced in place.

### REL-2756 Android build environment

- **Parent / sub-features:** REL-102
- **What it does:** The script prepares the SDK, NDK and Java paths before it calls the build tool.
- **Rules and edge cases:**
  - 1. The SDK path comes from ANDROID_HOME, then ANDROID_SDK_ROOT, then the Windows local app data folder.
  - 2. The NDK path is the newest folder under the SDK ndk folder when NDK_HOME is not set, sorted by number.
  - 3. The Java path is the first candidate that has a java program: the ANDROID_JAVA_HOME value, then known Android Studio folders.
  - 4. A Java path is set only if a candidate is found, otherwise the current value stays.
  - 5. The reason given is that very new JDKs break the build tool's parser.
  - 6. One line prints the SDK, NDK, Java and keystore paths with a question mark for unknown.
  - 7. The script never fails on a missing SDK at this stage.
  - 8. A test with a fake folder tree asserts the newest NDK is chosen.
- **Data:** none.
- **API and events:** a node script call.
- **UI:** none.
- **Repo placement:** `scripts/tauri-android.mjs`:`:24` to `:51`, `:80` to `:82`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/tauri-android.mjs`:`:24` to `:51`, `:80` to `:82`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2757 Java search list

- **Parent / sub-features:** REL-102
- **What it does:** The Java search list holds a personal drive path.
- **Rules and edge cases:**
  - 1. One candidate is a folder on the D drive named AndroidStudio, which only fits one machine, a finding.
  - 2. Other candidates are standard Windows, Mac and Linux install folders.
  - 3. A candidate that does not exist is skipped silently.
  - 4. The proposal is to drop the personal path and keep the environment variable.
  - 5. A machine with a different layout must set ANDROID_JAVA_HOME.
  - 6. The log line shows which path was used.
  - 7. The choice matters because the wrong JDK gives a class file version error late in the build.
  - 8. A test asserts the order of candidates.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/tauri-android.mjs`:`:40` to `:51`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/tauri-android.mjs`:`:40` to `:51`
- **Baseline:** `[~]` personal path `[ ]` remove.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2758 Release keystore handling

- **Parent / sub-features:** REL-102
- **What it does:** The release signing key comes from a secret or an existing file and is never made up.
- **Rules and edge cases:**
  - 1. If KEYSTORE_FILE points to a real file, nothing else is done.
  - 2. Otherwise a base64 secret in ANDROID_KEYSTORE_BASE64 is decoded to a file in the android app folder and used.
  - 3. A decode failure prints a warning and the build goes on.
  - 4. With neither source the script warns that release builds will fail and does not create a key.
  - 5. The comment says a throwaway key cannot update an installed app, so none is made.
  - 6. The default alias is learninghub when the file exists and no alias is set.
  - 7. The decoded file sits inside the source tree, and an ignore rule was not checked, a finding for secrets.
  - 8. A test asserts no file is created when no secret is set.
- **Data:** a keystore file.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/tauri-android.mjs`:`:53` to `:78`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/tauri-android.mjs`:`:53` to `:78`
- **Baseline:** `[x]` exists, ignore rule `[ ]` unchecked.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2759 Build call and exit

- **Parent / sub-features:** REL-102
- **What it does:** The script runs the build tool and mirrors its exit code.
- **Rules and edge cases:**
  - 1. The call is the tauri android command with the same arguments, run in the native app folder.
  - 2. The environment built above is passed in.
  - 3. On Windows the call goes through a shell.
  - 4. A non zero exit code ends the script with the same code.
  - 5. A zero exit code for a command that is not build ends the script with zero.
  - 6. Only the build command runs the steps after.
  - 7. No timeout is set.
  - 8. A test with a stub command asserts the code passes through.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/tauri-android.mjs`:`:84` to `:99`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/tauri-android.mjs`:`:84` to `:99`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2760 Canonical APK names

- **Parent / sub-features:** REL-102
- **What it does:** Built APKs are copied to fixed names by architecture.
- **Rules and edge cases:**
  - 1. The APK folder is searched through all subfolders for files ending in apk.
  - 2. A name with arm64 v8a is copied to Learning-HUB-arm64-v8a.apk.
  - 3. A name with armeabi v7a, x86 64 or universal gets its own fixed name.
  - 4. An APK matching none of these is listed but not copied.
  - 5. The copies are placed in the APK folder root.
  - 6. The names carry no version, so each build overwrites the last, a finding.
  - 7. The proposal is to add the version to the file name for the archive copy.
  - 8. A test with fake files asserts the four names.
- **Data:** four named APK files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/tauri-android.mjs`:`:101` to `:152`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/tauri-android.mjs`:`:101` to `:152`
- **Baseline:** `[x]` exists, version in name `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2761 Release upload rules

- **Parent / sub-features:** REL-102
- **What it does:** APKs are uploaded to a release only for the main branch or a version tag.
- **Rules and edge cases:**
  - 1. The upload needs the CI flag and a token.
  - 2. The branch main maps to the release named latest.
  - 3. A ref starting with v and a digit maps to that tag.
  - 4. Any other ref skips the upload and keeps the APKs as artifacts only.
  - 5. The comment says branch releases once polluted the releases page and created tags named like branches.
  - 6. If the release does not exist it is created with a fixed title and note, and a failure to create only warns.
  - 7. The upload uses clobber, so same named assets on latest are replaced, a finding.
  - 8. A test asserts a feature branch ref uploads nothing.
- **Data:** none.
- **API and events:** github release commands.
- **UI:** none.
- **Repo placement:** `scripts/tauri-android.mjs`:`:154` to `:206`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/tauri-android.mjs`:`:154` to `:206`
- **Baseline:** `[x]` exists, clobber `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2762 Failure handling after the build

- **Parent / sub-features:** REL-102
- **What it does:** Upload and post build failures do not fail the job.
- **Rules and edge cases:**
  - 1. An upload error prints a note that the upload was skipped and goes on.
  - 2. Any error in the post build step prints a notice and goes on.
  - 3. The script then exits with zero.
  - 4. A job can pass while no APK reached the release, a finding.
  - 5. The proposal is to exit non zero when the ref is a release target and the upload failed.
  - 6. Branch builds that skip uploads must still exit zero.
  - 7. The log line names the tag, so a reader can see what was tried.
  - 8. A test with a failing upload stub asserts the proposed exit code.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/tauri-android.mjs`:`:195` to `:213`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/tauri-android.mjs`:`:195` to `:213`
- **Baseline:** `[~]` defect, exit code `[ ]` proposal.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
