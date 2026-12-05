//! Delta-OTA update module (O1-02 skeleton): channel pointer + build manifest
//! contracts, minisign (Ed25519) signature verification and sha256 per-file
//! verification.
//!
//! Contracts mirror `packages/core/src/update/index.ts` — the single source of
//! truth for the update system (see docs/updates.md). The native layer owns
//! verification and NEVER degrades it to a warning: a manifest whose signature
//! does not verify, or a file whose sha256 mismatches, is hostile input and
//! stops the update flow (the update is aborted, never "installed anyway").
//!
//! Fetching uses `ureq` (blocking, std-only) as sanctioned by the O1-02 brief
//! ("ureq or use plugin http"); https is enforced before every request,
//! mirroring `assertHttps` in the core contract. A/B slot download and the
//! atomic pointer file are O1-03; boot-confirm rollback is O1-05.
//!
//! Rust-only deps (`minisign-verify`, `sha2`, `ureq`) are requested in
//! docs/SHARED_CHANGES.md — `Cargo.toml` is a LEAD-owned shared file.

// The fetch/verify/slot/patch surface below is the O1-02..O1-19 engine: it is
// fully tested but only partially wired to commands so far (the O1-08/O1-09
// runtime wiring is a later milestone), so the lib build legitimately carries
// not-yet-called public functions — same stage pattern as lock_win.rs.
#![allow(dead_code)]

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fmt;
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::LazyLock;
use std::time::Duration;

/// Blocking HTTP agent shared by metadata update fetches (manifests, pointers, signatures).
static AGENT: LazyLock<ureq::Agent> = LazyLock::new(|| {
    ureq::AgentBuilder::new()
        .timeout_connect(Duration::from_secs(10))
        .timeout(Duration::from_secs(30))
        .build()
});

/// Blocking HTTP agent for downloading large update artifacts (APK/zip packages).
/// Uses connect timeout (15s) and read timeout (30s per chunk), with NO overall
/// transfer timeout so large files (e.g. 21MB Android APKs) stream over slow networks.
static AGENT_DOWNLOAD: LazyLock<ureq::Agent> = LazyLock::new(|| {
    ureq::AgentBuilder::new()
        .timeout_connect(Duration::from_secs(15))
        .timeout_read(Duration::from_secs(30))
        .build()
});

// ─── Contracts (mirror packages/core/src/update/index.ts) ────────────────────

/// Release channels, most-to-least volatile: `nightly` → `beta` → `stable`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum UpdateChannel {
    Nightly,
    Beta,
    Stable,
}

impl UpdateChannel {
    /// Pointer document name for the channel (`nightly.json`, …).
    pub fn pointer_file(&self) -> &'static str {
        match self {
            UpdateChannel::Nightly => "nightly.json",
            UpdateChannel::Beta => "beta.json",
            UpdateChannel::Stable => "stable.json",
        }
    }
}

/// One file inside a content-addressed manifest (`updateFileSchema`).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateFile {
    /// Repo-root-relative path within the `.next-tauri` export.
    pub path: String,
    /// sha256 of the file bytes, lowercase hex — the content address.
    pub sha256: String,
    /// File size in bytes.
    pub size: u64,
}

/// One delta patch entry (`updatePatchSchema`).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdatePatch {
    /// Version the patch applies from; must equal the installed version.
    pub from_version: String,
    /// https URL of the patch artifact on the release.
    pub url: String,
    /// sha256 of the patch artifact bytes, lowercase hex.
    pub sha256: String,
    /// Patch artifact size in bytes.
    pub size: u64,
}

/// One full Android APK artifact (`updateAndroidPackageSchema`), content-
/// addressed like every other update file. The sideload flow picks the entry
/// matching the device ABI and hands it to PackageInstaller after verification.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateAndroidPackage {
    /// https URL of the APK release asset.
    pub url: String,
    /// sha256 of the APK bytes, lowercase hex.
    pub sha256: String,
    /// APK size in bytes.
    pub size: u64,
}

/// The content-addressed build manifest (`updateManifestSchema`).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateManifest {
    /// Manifest contract version — the client refuses anything but 1.
    pub manifest_version: u8,
    /// Channel this build was published to.
    pub channel: UpdateChannel,
    /// Semver-ish build version (see `compare_versions` in the core contract).
    pub version: String,
    /// Git commit the build was produced from.
    pub build_sha: String,
    /// RFC 3339 publication timestamp.
    pub created_at: String,
    /// Minimum native shell version this web build runs against.
    pub min_native_version: String,
    /// True when a new installer/APK is required (not a web-only hot update).
    pub requires_native: bool,
    /// Content-addressed file list of the `.next-tauri` export.
    pub files: Vec<UpdateFile>,
    /// Delta patches from up to the 5 most recent previous versions.
    #[serde(default)]
    pub patches: Vec<UpdatePatch>,
    /// https URL of the full package — the patch fallback.
    pub full_package_url: String,
    /// Byte size of the full-package artifact (optional; older manifests lack
    /// it). The banner shows an honest installer size when present.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub full_package_size: Option<u64>,
    /// Per-platform full Android APKs (optional/additive; keys are the
    /// `android-*` platform names). Older clients ignore the field; manifests
    /// without it offer no Android sideload path.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub android_packages: Option<std::collections::HashMap<String, UpdateAndroidPackage>>,
}

/// The per-channel pointer document (`updatePointerSchema`).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdatePointer {
    /// Channel the pointer belongs to.
    pub channel: UpdateChannel,
    /// Current version on the channel.
    pub version: String,
    /// https URL of the signed manifest for this build.
    pub manifest_url: String,
    /// RFC 3339 timestamp of when the pointer was published.
    pub published_at: String,
    /// Optional human-facing release notes for the banner/changelog panel.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub notes: Option<String>,
    /// Staged rollout percent (0..=100); absent means everyone.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub rollout_percent: Option<u8>,
}

// ─── Errors ──────────────────────────────────────────────────────────────────

/// Everything that can go wrong while consuming the update feed.
#[derive(Debug)]
pub enum UpdateError {
    /// Fetch failed (network, timeout, non-2xx) or the URL was not https.
    Network(String),
    /// A document did not match its contract (serde parse or version guard).
    Parse(String),
    /// Minisign signature did not verify against the committed public key.
    Signature(String),
    /// A sha256 digest did not match the manifest's content address.
    Hash(String),
    /// The operation was refused by policy (e.g. Max Focus session active).
    Refused(String),
    /// An argument was malformed before any I/O happened.
    InvalidInput(String),
}

impl fmt::Display for UpdateError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            UpdateError::Network(m) => write!(f, "update network error: {m}"),
            UpdateError::Parse(m) => write!(f, "update document parse error: {m}"),
            UpdateError::Signature(m) => write!(f, "update signature error: {m}"),
            UpdateError::Hash(m) => write!(f, "update hash error: {m}"),
            UpdateError::Refused(m) => write!(f, "update refused: {m}"),
            UpdateError::InvalidInput(m) => write!(f, "update input error: {m}"),
        }
    }
}

impl std::error::Error for UpdateError {}

// ─── Parse (contract guards) ─────────────────────────────────────────────────

/// Parses a pointer document (`nightly.json`). No signature: the pointer is a
/// convenience locator; the manifest it names is the security boundary.
pub fn parse_pointer(json: &str) -> Result<UpdatePointer, UpdateError> {
    serde_json::from_str(json).map_err(|e| UpdateError::Parse(format!("pointer: {e}")))
}

/// Parses a manifest document (`manifest.json`) and enforces the contract
/// version guard: the client understands exactly `manifestVersion: 1`.
pub fn parse_manifest(json: &str) -> Result<UpdateManifest, UpdateError> {
    let manifest: UpdateManifest =
        serde_json::from_str(json).map_err(|e| UpdateError::Parse(format!("manifest: {e}")))?;
    if manifest.manifest_version != 1 {
        return Err(UpdateError::Parse(format!(
            "unsupported manifestVersion {} (client supports 1)",
            manifest.manifest_version
        )));
    }
    Ok(manifest)
}

// ─── Fetch (https-only) ──────────────────────────────────────────────────────

/// Rejects anything that is not an absolute `https://` URL (core design law).
/// Deliberately dependency-free: the host must be non-empty and free of
/// whitespace; `ureq` performs full URL parsing afterwards and fails closed.
fn assert_https(url: &str) -> Result<(), UpdateError> {
    let rest = match url.strip_prefix("https://") {
        Some(rest) => rest,
        None => {
            return Err(UpdateError::InvalidInput(format!(
                "update URL must be absolute https: {url}"
            )))
        }
    };
    let host = rest.split(['/', '?', '#']).next().unwrap_or("");
    if host.is_empty() || host.contains(char::is_whitespace) {
        return Err(UpdateError::InvalidInput(format!(
            "update URL has no usable host: {url}"
        )));
    }
    Ok(())
}

/// GETs a UTF-8 document over https only.
fn http_get(url: &str) -> Result<String, UpdateError> {
    assert_https(url)?;
    let response = AGENT
        .get(url)
        .call()
        .map_err(|e| UpdateError::Network(e.to_string()))?;
    response
        .into_string()
        .map_err(|e| UpdateError::Network(format!("body read failed: {e}")))
}

/// Fetches the channel pointer from `{base_url}/{channel}.json`
/// (e.g. `https://…/releases/latest/nightly.json`).
pub fn fetch_pointer(base_url: &str, channel: UpdateChannel) -> Result<UpdatePointer, UpdateError> {
    let base = base_url.trim_end_matches('/');
    let pointer = parse_pointer(&http_get(&format!("{base}/{}", channel.pointer_file()))?)?;
    if pointer.channel != channel {
        return Err(UpdateError::Parse(format!(
            "pointer channel {:?} does not match requested {:?}",
            pointer.channel, channel
        )));
    }
    Ok(pointer)
}

/// Fetches the signed manifest (`manifest_url`) plus its sidecar signature
/// (`{manifest_url}.sig` — the tauri signer's artifact,
/// `base64(minisign text)`; [`verify_minisign`] unwraps that layer).
pub fn fetch_manifest(manifest_url: &str) -> Result<(UpdateManifest, String), UpdateError> {
    let manifest = parse_manifest(&http_get(manifest_url)?)?;
    let signature = http_get(&format!("{manifest_url}.sig"))?;
    let signature = signature.trim().to_string();
    if signature.is_empty() {
        return Err(UpdateError::Signature("empty manifest signature".into()));
    }
    Ok((manifest, signature))
}

// ─── Verification ────────────────────────────────────────────────────────────

/// Minimal standard-alphabet base64 decoder for minisign artifacts.
///
/// Self-contained on purpose (no `base64` crate for one decode path — same
/// pattern as `idle.rs`'s self-contained externs). STRICT canonical base64:
/// the input length must be a multiple of 4, `=` may only appear as trailing
/// padding (at most 2) and any invalid character rejects the WHOLE input with
/// `None` — a partially-decoded prefix is never returned (the artifacts this
/// feeds are signed material; garbage in, `None` out).
fn base64_decode(input: &str) -> Option<Vec<u8>> {
    const ALPHABET: &[u8; 64] =
        b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut reverse = [255u8; 256];
    for (index, &c) in ALPHABET.iter().enumerate() {
        reverse[c as usize] = index as u8;
    }
    let bytes = input.as_bytes();
    if bytes.len() % 4 != 0 {
        return None;
    }
    let mut out = Vec::with_capacity(bytes.len() / 4 * 3);
    let mut acc: u32 = 0;
    let mut bits: u32 = 0;
    let mut padding_seen = false;
    let mut padding_count = 0u32;
    for &byte in bytes {
        if byte == b'=' {
            padding_seen = true;
            padding_count += 1;
            continue;
        }
        if padding_seen {
            return None; // data after padding
        }
        let value = reverse[byte as usize];
        if value == 255 {
            return None;
        }
        acc = (acc << 6) | value as u32;
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push(((acc >> bits) & 0xFF) as u8);
            acc &= (1 << bits) - 1;
        }
    }
    if padding_count > 2 {
        return None;
    }
    Some(out)
}

/// The minisign TEXT (comment + base64 lines) behind a wire artifact.
///
/// The nightly CI signer (O1-08) is the tauri CLI, which wraps the minisign
/// text in ONE layer of base64 — both the `.sig` release assets and the
/// updater public key committed to `tauri.conf.json` are
/// `base64(minisign text)`. Texts that already start with the minisign
/// untrusted-comment line pass through unchanged.
fn minisign_text(artifact: &str) -> String {
    let trimmed = artifact.trim();
    if trimmed.starts_with("untrusted comment:") {
        return trimmed.to_string();
    }
    base64_decode(trimmed)
        .and_then(|bytes| String::from_utf8(bytes).ok())
        .unwrap_or_else(|| trimmed.to_string())
}

/// Verifies a minisign (Ed25519) signature over `data`.
///
/// `pub_key_b64` is the updater public key as committed (O1-09:
/// `tauri.conf.json` / `keys/lh-update.key.pub` — `base64(minisign .pub
/// text)`); `signature_b64` is the nightly CI signer's sidecar artifact
/// (O1-08: `base64(minisign .sig text)`). Both accept the already-unwrapped
/// minisign text too. `minisign-verify` 0.2 parses the standard four-line
/// minisign formats (`PublicKey::decode` / `Signature::decode`) and verifies
/// the pre-hashed ("ED") signatures the tauri signer emits; legacy "Ed"
/// signatures are refused (`allow_legacy = false`).
pub fn verify_minisign(
    pub_key_b64: &str,
    signature_b64: &str,
    data: &[u8],
) -> Result<(), UpdateError> {
    let pk = minisign_verify::PublicKey::decode(&minisign_text(pub_key_b64))
        .map_err(|e| UpdateError::InvalidInput(format!("public key: {e}")))?;
    let sig = minisign_verify::Signature::decode(&minisign_text(signature_b64))
        .map_err(|e| UpdateError::Signature(format!("signature: {e}")))?;
    pk.verify(data, &sig, false).map_err(|e| {
        UpdateError::Signature(format!(
            "minisign signature did not verify — treating the document as hostile ({e})"
        ))
    })
}

/// Verifies the manifest signature over the EXACT bytes that were fetched —
/// the canonical `manifest.json` bytes, not a re-serialization.
pub fn verify_manifest_signature(
    manifest_json_bytes: &[u8],
    signature_b64: &str,
    pub_key_b64: &str,
) -> Result<(), UpdateError> {
    verify_minisign(pub_key_b64, signature_b64, manifest_json_bytes)
}

/// Lowercase-hex sha256 of `data`.
pub fn hash_hex(data: &[u8]) -> String {
    let digest = Sha256::digest(data);
    to_hex(&digest)
}

/// Verifies `data` against the manifest's lowercase-hex sha256 content address.
pub fn verify_file_hash(data: &[u8], expected_sha256: &str) -> Result<(), UpdateError> {
    if !is_valid_sha256(expected_sha256) {
        return Err(UpdateError::InvalidInput(format!(
            "malformed sha256 in manifest: {expected_sha256:?}"
        )));
    }
    let actual = hash_hex(data);
    if actual == expected_sha256 {
        Ok(())
    } else {
        Err(UpdateError::Hash(format!(
            "sha256 mismatch: expected {expected_sha256}, got {actual}"
        )))
    }
}

/// Verifies the file at `path` against the manifest's lowercase-hex sha256 content address
/// by streaming from disk in 64KB chunks (RAM bounded, no whole-file allocation).
pub fn verify_path_hash(path: &Path, expected_sha256: &str) -> Result<(), UpdateError> {
    if !is_valid_sha256(expected_sha256) {
        return Err(UpdateError::InvalidInput(format!(
            "malformed sha256 in manifest: {expected_sha256:?}"
        )));
    }
    let mut file = fs::File::open(path)
        .map_err(|e| UpdateError::Network(format!("open {path:?} for hash: {e}")))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 64 * 1024];
    loop {
        let n = file
            .read(&mut buf)
            .map_err(|e| UpdateError::Network(format!("read {path:?} for hash: {e}")))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    let actual = to_hex(&hasher.finalize());
    if actual == expected_sha256 {
        Ok(())
    } else {
        Err(UpdateError::Hash(format!(
            "sha256 mismatch: expected {expected_sha256}, got {actual}"
        )))
    }
}

/// True when `s` is exactly 64 lowercase hex characters.
fn is_valid_sha256(s: &str) -> bool {
    s.len() == 64 && s.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}

/// Byte → lowercase hex.
fn to_hex(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len() * 2);
    for b in bytes {
        out.push(char::from_digit((b >> 4) as u32, 16).unwrap_or('0'));
        out.push(char::from_digit((b & 0x0f) as u32, 16).unwrap_or('0'));
    }
    out
}

// ─── A/B slots (O1-03) ───────────────────────────────────────────────────────
//
// The web payload lives in two sibling slots under
// `<app_data_dir>/updates/`:
//
//   slots/slot-a/…           ← full `.next-tauri` export of one build
//   slots/slot-b/…           ← the other build
//   slot-pointer.json        ← `{ "active": "slot-a" }` — THE switch
//
// Downloads always target the INACTIVE slot; the pointer is flipped with a
// tmp+rename atomic write only after a slot is complete and hash-verified.
// A crash can therefore leave a stale inactive slot, never a half-written
// active one. Serving the active slot over a custom URI scheme is O1-04;
// boot-confirm rollback (O1-05) lives in {@link boot_reconcile} below.

/// How many consecutive boots the ACTIVE slot may start WITHOUT the webview
/// confirming ready before it is declared broken and rolled back. Three gives
/// a flaky-but-recoverable shell two extra chances before reverting.
pub const MAX_BOOT_MISSES: u32 = 3;

/// The two install slots.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum SlotId {
    /// First slot — also the implicit default on first run (the bundled app).
    #[serde(rename = "slot-a")]
    A,
    /// Second slot.
    #[serde(rename = "slot-b")]
    B,
}

impl SlotId {
    /// The other slot (A ↔ B).
    pub fn other(self) -> SlotId {
        match self {
            SlotId::A => SlotId::B,
            SlotId::B => SlotId::A,
        }
    }

    /// Directory name inside `slots/`.
    pub fn dir_name(self) -> &'static str {
        match self {
            SlotId::A => "slot-a",
            SlotId::B => "slot-b",
        }
    }
}

/// The atomic slot switch. Extra fields added later must keep parsing older
/// pointer files (serde ignores unknown fields; missing optionals default).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SlotPointer {
    /// Slot the webview currently loads from.
    pub active: SlotId,
    /// RFC 3339 timestamp of the last flip (informational).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub updated_at: Option<String>,
    /// O1-05: consecutive boots the active slot started without the webview
    /// confirming ready. Reset to 0 by `confirm_boot_ready`; at
    /// `MAX_BOOT_MISSES` the pointer flips back to the previous slot.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub missed_confirmations: Option<u32>,
}

/// `<base>/slots/` — the two slot directories.
pub fn slots_root(base_dir: &Path) -> PathBuf {
    base_dir.join("slots")
}

/// `<base>/slot-pointer.json` — the atomic A/B switch file.
pub fn pointer_path(base_dir: &Path) -> PathBuf {
    base_dir.join("slot-pointer.json")
}

/// `<base>/slots/<slot>/` — one build's payload.
pub fn slot_dir(base_dir: &Path, slot: SlotId) -> PathBuf {
    slots_root(base_dir).join(slot.dir_name())
}

/// `<base>/slots/<slot>/manifest.json` — the EXACT signed manifest bytes of
/// the build in that slot (kept verbatim for future patch diffs, O1-19).
pub fn slot_manifest_path(base_dir: &Path, slot: SlotId) -> PathBuf {
    slot_dir(base_dir, slot).join("manifest.json")
}

/// Reads the pointer. A missing pointer file means first run: slot A is
/// active (the bundled payload is conceptually slot A).
pub fn read_pointer(base_dir: &Path) -> Result<SlotPointer, UpdateError> {
    match fs::read_to_string(pointer_path(base_dir)) {
        Ok(json) => serde_json::from_str(&json)
            .map_err(|e| UpdateError::Parse(format!("slot-pointer.json: {e}"))),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(SlotPointer {
            active: SlotId::A,
            updated_at: None,
            missed_confirmations: None,
        }),
        Err(e) => Err(UpdateError::Network(format!(
            "reading slot-pointer.json failed: {e}"
        ))),
    }
}

/// Atomically writes the pointer: serialize → write `<path>.tmp` → rename
/// over the target. `std::fs::rename` replaces an existing destination on
/// Windows (MoveFileEx + `MOVEFILE_REPLACE_EXISTING`), so readers on every
/// platform observe either the old or the new pointer — never a torn write.
pub fn write_pointer_atomic(base_dir: &Path, pointer: &SlotPointer) -> Result<(), UpdateError> {
    let json = serde_json::to_string_pretty(pointer)
        .map_err(|e| UpdateError::Parse(format!("serialize pointer: {e}")))?;
    let path = pointer_path(base_dir);
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, json.as_bytes())
        .map_err(|e| UpdateError::Network(format!("writing pointer tmp file: {e}")))?;
    fs::rename(&tmp, &path).map_err(|e| UpdateError::Network(format!(
        "renaming pointer into place (atomic flip): {e}"
    )))?;
    Ok(())
}

/// Slot currently selected by the pointer (default A on first run).
pub fn active_slot(base_dir: &Path) -> Result<SlotId, UpdateError> {
    Ok(read_pointer(base_dir)?.active)
}

/// Slot downloads target — always the complement of the active slot.
pub fn inactive_slot(base_dir: &Path) -> Result<SlotId, UpdateError> {
    Ok(active_slot(base_dir)?.other())
}

/// Current slot occupancy, as reported by {@link list_current}.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SlotStatus {
    /// Slot the webview currently loads from.
    pub active: SlotId,
    /// The download target.
    pub inactive: SlotId,
    /// Version installed in the active slot (`None` = bundled first run).
    pub active_version: Option<String>,
    /// Version parked in the inactive slot (`None` = empty).
    pub inactive_version: Option<String>,
}

/// Lists the current A/B state: which slot is active and which versions are
/// installed where (read from each slot's stored `manifest.json`).
pub fn list_current(base_dir: &Path) -> Result<SlotStatus, UpdateError> {
    let active = active_slot(base_dir)?;
    let inactive = active.other();
    Ok(SlotStatus {
        active,
        inactive,
        active_version: slot_version(base_dir, active)?,
        inactive_version: slot_version(base_dir, inactive)?,
    })
}

/// Version of the build parked in `slot` (from its stored manifest), or
/// `None` when the slot has never been filled.
fn slot_version(base_dir: &Path, slot: SlotId) -> Result<Option<String>, UpdateError> {
    let path = slot_manifest_path(base_dir, slot);
    match fs::read_to_string(&path) {
        Ok(json) => Ok(Some(parse_manifest(&json)?.version)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(UpdateError::Parse(format!(
            "reading slot manifest {:?}: {e}",
            path
        ))),
    }
}

/// Derives the files base URL from a manifest URL: the release asset
/// directory the manifest was fetched from (CI uploads every payload file
/// next to `manifest.json`, see O1-08). https-only: every URL this feeds is
/// fetched, so the core https law is enforced HERE too, before anything can
/// be built from the base.
pub fn files_base_url(manifest_url: &str) -> Result<String, UpdateError> {
    assert_https(manifest_url)?;
    match manifest_url.trim_end_matches('/').strip_suffix("/manifest.json") {
        Some(base) if !base.is_empty() => Ok(base.to_string()),
        _ => Err(UpdateError::InvalidInput(format!(
            "manifest URL does not end in /manifest.json: {manifest_url}"
        ))),
    }
}

/// Fetches one manifest file as raw bytes over https (release asset).
pub fn fetch_file_bytes(file_base_url: &str, file: &UpdateFile) -> Result<Vec<u8>, UpdateError> {
    let url = format!("{}/{}", file_base_url.trim_end_matches('/'), file.path);
    assert_https(&url)?;
    let response = AGENT
        .get(&url)
        .call()
        .map_err(|e| UpdateError::Network(format!("fetch {}: {e}", file.path)))?;
    // No capacity hint from the manifest: a hostile manifest could claim a
    // multi-GB size and force an allocation. read_to_end grows on demand.
    let mut bytes = Vec::new();
    response
        .into_reader()
        .read_to_end(&mut bytes)
        .map_err(|e| UpdateError::Network(format!("read {}: {e}", file.path)))?;
    Ok(bytes)
}

/// True when `path` is a safe relative path for a slot file: POSIX-style,
/// no absolute prefix, no `.`/`..`/empty segments, no backslashes. Manifest
/// paths come from the (signed) CI generator, but the slot writer still
/// refuses anything that could escape the slot directory.
fn is_unsafe_rel_path(path: &str) -> bool {
    path.is_empty()
        || path.starts_with('/')
        || path.starts_with('\\')
        || path.contains('\\')
        || path.split('/').any(|seg| seg.is_empty() || seg == "." || seg == "..")
}

/// Clears the INACTIVE slot and fills it with the manifest's files:
/// every file is fetched through `fetch_file`, hash-verified BEFORE it is
/// written, and placed at `slots/<slot>/<path>`. The exact (signed) manifest
/// bytes are stored as the slot's `manifest.json`.
///
/// The pointer is deliberately NOT touched here — a failed or interrupted
/// download can only leave a stale inactive slot, never poison the active
/// install. Flipping is an explicit `promote_inactive_slot` call.
pub fn download_to_inactive_slot<F>(
    base_dir: &Path,
    manifest: &UpdateManifest,
    manifest_bytes: &[u8],
    file_base_url: &str,
    fetch_file: F,
) -> Result<SlotId, UpdateError>
where
    F: Fn(&UpdateFile) -> Result<Vec<u8>, UpdateError>,
{
    assert_https(file_base_url)?;
    let slot = inactive_slot(base_dir)?;
    let dir = slot_dir(base_dir, slot);

    // Start the slot from scratch so a stale previous build can never leak
    // files into the new one.
    if dir.exists() {
        fs::remove_dir_all(&dir).map_err(|e| UpdateError::Network(format!("clearing slot: {e}")))?;
    }
    fs::create_dir_all(&dir).map_err(|e| UpdateError::Network(format!("creating slot: {e}")))?;

    for file in &manifest.files {
        if is_unsafe_rel_path(&file.path) {
            return Err(UpdateError::InvalidInput(format!(
                "unsafe path in manifest: {:?}",
                file.path
            )));
        }
        let bytes = fetch_file(file)?;
        if bytes.len() as u64 != file.size {
            return Err(UpdateError::Hash(format!(
                "size mismatch for {}: manifest says {} bytes, got {}",
                file.path,
                file.size,
                bytes.len()
            )));
        }
        // Verify BEFORE writing: a tampered download never touches the disk.
        verify_file_hash(&bytes, &file.sha256)?;
        let dest = dir.join(&file.path);
        if let Some(parent) = dest.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| UpdateError::Network(format!("mkdir {}: {e}", file.path)))?;
        }
        fs::write(&dest, &bytes)
            .map_err(|e| UpdateError::Network(format!("write {}: {e}", file.path)))?;
    }

    // Keep the signed artifact verbatim — the slot's own manifest.
    fs::write(slot_manifest_path(base_dir, slot), manifest_bytes)
        .map_err(|e| UpdateError::Network(format!("write slot manifest: {e}")))?;
    Ok(slot)
}

/// Atomically flips the pointer to the INACTIVE slot (the one
/// `download_to_inactive_slot` just filled and verified). The new slot
/// starts with a fresh boot-confirm budget.
pub fn promote_inactive_slot(base_dir: &Path) -> Result<SlotId, UpdateError> {
    let next = inactive_slot(base_dir)?;
    write_pointer_atomic(
        base_dir,
        &SlotPointer {
            active: next,
            updated_at: None,
            missed_confirmations: Some(0),
        },
    )?;
    Ok(next)
}

// ─── Boot-confirm rollback (O1-05) ───────────────────────────────────────────

/// Called ONCE per app boot, before the webview loads: reconciles the
/// boot-confirm counter of the active slot.
///
/// - counter ≥ `MAX_BOOT_MISSES` → the active slot never confirmed ready on
///   `MAX_BOOT_MISSES` consecutive boots: it is declared broken and the
///   pointer flips BACK to the other slot (which holds the previously
///   confirmed build — downloads target the inactive slot and promotion
///   swaps roles). Counter resets; the broken slot becomes the next
///   download target, so the system self-heals.
/// - otherwise → counter increments: this boot is pending confirmation.
///
/// The webview invokes `update_confirm_boot_ready` once it is actually
/// serving, which resets the counter (`confirm_boot_ready`). Every write is
/// the atomic tmp+rename, so a crash mid-boot can never lose the counter.
pub fn boot_reconcile(base_dir: &Path) -> Result<SlotId, UpdateError> {
    let mut pointer = read_pointer(base_dir)?;
    let missed = pointer.missed_confirmations.unwrap_or(0);
    if missed >= MAX_BOOT_MISSES {
        let broken = pointer.active;
        pointer.active = broken.other();
        pointer.missed_confirmations = Some(0);
        write_pointer_atomic(base_dir, &pointer)?;
        log::warn!(
            "update: slot {:?} missed {} consecutive boot confirmations — rolled back to {:?}",
            broken,
            MAX_BOOT_MISSES,
            pointer.active
        );
        return Ok(pointer.active);
    }
    pointer.missed_confirmations = Some(missed + 1);
    write_pointer_atomic(base_dir, &pointer)?;
    log::info!(
        "update: boot on slot {:?} pending confirmation ({}/{} missed so far)",
        pointer.active,
        missed + 1,
        MAX_BOOT_MISSES
    );
    Ok(pointer.active)
}

/// The webview confirmed it is serving from the active slot. Resets the
/// boot-confirm counter (no-op write when it is already 0).
pub fn confirm_boot_ready(base_dir: &Path) -> Result<(), UpdateError> {
    let mut pointer = read_pointer(base_dir)?;
    if pointer.missed_confirmations.unwrap_or(0) != 0 {
        pointer.missed_confirmations = Some(0);
        write_pointer_atomic(base_dir, &pointer)?;
        log::info!("update: webview confirmed boot ready — counter reset");
    }
    Ok(())
}

// ─── Slot ownership (a payload never outlives the app version that staged it) ─

/// Identity of the app version that wrote the A/B slots: the running shell plus
/// the web export packed inside it.
///
/// Why this exists. An APK install (or an installer run on Windows) replaces the
/// shell and its bundled `.next-tauri` export, but the OS keeps app data across
/// that update, so `<app_data_dir>/updates/slots/` survives it. The serving seam
/// prefers a complete slot over the bundled export (`serve_slot_protocol` in
/// `lib.rs`), so without this check a payload downloaded by the PREVIOUS app
/// version keeps shadowing the bundle the user just installed: the app updates
/// and still renders the old build. Stamping the payload with the app version
/// that staged it — and discarding it when the running version differs — is what
/// closes that hole.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SlotOwner {
    /// Shell version — `tauri.conf.json` `version`, which CI bakes per build.
    pub shell_version: String,
    /// `version` from the bundled `version.json` (stamped per build by
    /// `scripts/tauri-web.mjs`). `None` on a build that never got the stamp.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub bundle_version: Option<String>,
    /// sha256 of the bundled `index.html` — the export's entry point, which
    /// names every content-hashed chunk. Catches a changed bundle even when
    /// `version.json` is missing or was never rewritten.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub bundle_fingerprint: Option<String>,
}

/// What {@link reconcile_slot_owner} found on disk.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SlotReconcile {
    /// No slot content at all — the bundled export is what runs.
    NoPayload,
    /// A stamped payload that belongs to this app version: keep serving it.
    Kept,
    /// Slot content that cannot belong to this app version: it was cleared.
    Discarded(String),
}

/// `<base>/slot-owner.json` — which app version staged the payload in `slots/`.
pub fn slot_owner_path(base_dir: &Path) -> PathBuf {
    base_dir.join("slot-owner.json")
}

/// Reads the slot owner stamp. `None` when it is absent or unparseable — both
/// mean "cannot prove this payload belongs to the running build".
pub fn read_slot_owner(base_dir: &Path) -> Option<SlotOwner> {
    let json = fs::read_to_string(slot_owner_path(base_dir)).ok()?;
    serde_json::from_str(&json).ok()
}

/// Atomically writes the slot owner stamp (tmp + rename, the same discipline as
/// the pointer: a torn stamp would read as "no owner" and cost a payload).
pub fn write_slot_owner(base_dir: &Path, owner: &SlotOwner) -> Result<(), UpdateError> {
    let json = serde_json::to_string_pretty(owner)
        .map_err(|e| UpdateError::Parse(format!("serialize slot owner: {e}")))?;
    fs::create_dir_all(base_dir)
        .map_err(|e| UpdateError::Network(format!("creating updates dir: {e}")))?;
    let path = slot_owner_path(base_dir);
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, json.as_bytes())
        .map_err(|e| UpdateError::Network(format!("writing slot owner tmp: {e}")))?;
    fs::rename(&tmp, &path)
        .map_err(|e| UpdateError::Network(format!("renaming slot owner into place: {e}")))?;
    Ok(())
}

/// True when a payload stamped by `recorded` may be served by `current`.
///
/// Every component must agree: a new shell, or a new bundled export, means the
/// payload was staged for a different app version and is no longer the newest
/// code on the device. `None` on both sides (a build without `version.json`)
/// still counts as agreement — the fingerprint carries the comparison then.
pub fn slot_owner_matches(recorded: &SlotOwner, current: &SlotOwner) -> bool {
    recorded.shell_version == current.shell_version
        && recorded.bundle_version == current.bundle_version
        && recorded.bundle_fingerprint == current.bundle_fingerprint
}

/// Drops every stored payload: both slot directories, the atomic pointer and
/// the owner stamp. Used when the payload cannot belong to this app version.
///
/// Downloaded APKs (`android-update-*.apk`) and patch zips are left alone: they
/// are never served, and an install the user already started may still hold the
/// APK file open.
pub fn clear_slots(base_dir: &Path) -> Result<(), UpdateError> {
    let slots = slots_root(base_dir);
    if slots.exists() {
        fs::remove_dir_all(&slots)
            .map_err(|e| UpdateError::Network(format!("clearing slots: {e}")))?;
    }
    let pointer = pointer_path(base_dir);
    let _ = fs::remove_file(&pointer);
    let _ = fs::remove_file(pointer.with_extension("json.tmp"));
    let _ = fs::remove_file(slot_owner_path(base_dir));
    Ok(())
}

/// Promotes the inactive slot AND stamps the payload with the identity of the
/// app version that staged it. The stamp is written first: if the promote then
/// fails, the staged payload is already owned by this build and the next boot
/// keeps it instead of throwing it away.
pub fn promote_inactive_slot_owned(
    base_dir: &Path,
    owner: &SlotOwner,
) -> Result<SlotId, UpdateError> {
    write_slot_owner(base_dir, owner)?;
    promote_inactive_slot(base_dir)
}

/// Boot-time guard (called before {@link boot_reconcile}, before the webview
/// loads): a stored payload survives only while it belongs to the app version
/// that staged it.
///
/// - stamped payload whose owner matches this build → `Kept`, served as usual;
/// - stamped payload whose owner differs → this is an APK/installer update over
///   app data that still holds the previous build's payload → `Discarded`;
/// - payload with NO stamp → `Discarded` too: this check only exists in builds
///   newer than an unstamped payload, so such a payload was staged by an older
///   app version (that is exactly the install-over-November-build case), or the
///   download never finished. Either way the bundled export is the correct
///   payload for this build.
///
/// Discarding is deliberately not a crash path: an unreadable directory or a
/// failed delete is logged by the caller and the bundled export still serves,
/// because `active_slot_is_complete` is false once the pointer is gone.
pub fn reconcile_slot_owner(
    base_dir: &Path,
    current: &SlotOwner,
) -> Result<SlotReconcile, UpdateError> {
    let has_payload =
        slot_dir(base_dir, SlotId::A).exists() || slot_dir(base_dir, SlotId::B).exists();
    if !has_payload {
        // Nothing staged: drop a stamp left behind by an interrupted clear.
        let _ = fs::remove_file(slot_owner_path(base_dir));
        return Ok(SlotReconcile::NoPayload);
    }

    match read_slot_owner(base_dir) {
        Some(recorded) if slot_owner_matches(&recorded, current) => Ok(SlotReconcile::Kept),
        Some(recorded) => {
            let reason = format!(
                "payload staged by app {} (bundle {:?}), running app {} (bundle {:?})",
                recorded.shell_version,
                recorded.bundle_version,
                current.shell_version,
                current.bundle_version
            );
            clear_slots(base_dir)?;
            Ok(SlotReconcile::Discarded(reason))
        }
        None => {
            clear_slots(base_dir)?;
            Ok(SlotReconcile::Discarded(
                "payload has no owner stamp (staged by an older app version)".to_string(),
            ))
        }
    }
}

// ─── Never-apply-during-Max-Focus (O1-06) ────────────────────────────────────

/// Whether a pending update may be applied (promote + restart) right now.
///
/// Locked policy: ask-first, apply on restart — and NEVER while a Max Focus
/// session is active (an apply swaps the webview payload under the lock and
/// can kill the session machinery mid-flight). The web layer reports session
/// liveness via the focus session commands (M2-23); this pure gate is the
/// Rust mirror of `updateApplyGate` in
/// `packages/core/src/focus-lock/session.ts`.
pub fn can_apply_update(session_active: bool) -> Result<(), UpdateError> {
    if session_active {
        Err(UpdateError::Refused(
            "Max Focus session is active — apply deferred until it ends".into(),
        ))
    } else {
        Ok(())
    }
}

/// `promote_inactive_slot` behind the O1-06 policy gate: refuses with the
/// pointer untouched while a Max Focus session is active.
pub fn promote_inactive_slot_if_allowed(
    base_dir: &Path,
    session_active: bool,
) -> Result<SlotId, UpdateError> {
    can_apply_update(session_active)?;
    promote_inactive_slot(base_dir)
}

// ─── Resumable ranged download (O1-16) ──────────────────────────────────────

/// What the server answered to a ranged GET.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum RangeResponse {
    /// HTTP 206 — the server honored `Range:`; bytes continue the file.
    Partial(Vec<u8>),
    /// HTTP 200 — the server ignored `Range:` and returned the WHOLE file;
    /// the caller must restart from scratch.
    Full(Vec<u8>),
}

/// `Range:` header value to resume a download at byte `start` (open-ended to
/// EOF — the server sends the remainder, which we hash-verify in full).
pub fn range_header(start: u64) -> String {
    format!("bytes={start}-")
}

/// Bytes already on disk = the resume offset. A missing file means "start
/// over"; a stale/partial file means "continue at its length".
pub fn resume_offset(dest: &Path) -> u64 {
    fs::metadata(dest).map(|m| m.len()).unwrap_or(0)
}

/// Downloaded/total as a 0–100 percentage (saturating; totals of 0 report 100
/// only when downloaded is 0 — a 0-byte file is "done").
pub fn progress_percent(downloaded: u64, total: u64) -> u64 {
    if total == 0 {
        return 100;
    }
    ((downloaded.min(total) * 100) / total).min(100)
}

/// Performs the actual ranged GET for `download_resumable`. Production binds
/// this to `fetch_range_http`; tests inject in-memory responses.
pub trait RangeFetcher {
    /// Fetches the file bytes from `start` to EOF.
    fn fetch_range(&mut self, start: u64) -> Result<RangeResponse, UpdateError>;
}

/// HTTP ranged GET via the download agent (https-only). Maps 206 →
/// `Partial`, 200 → `Full`; anything else is a network error.
pub fn fetch_range_http(url: &str, start: u64) -> Result<RangeResponse, UpdateError> {
    assert_https(url)?;
    let response = AGENT_DOWNLOAD
        .get(url)
        .set("Range", &range_header(start))
        .call()
        .map_err(|e| UpdateError::Network(format!("ranged GET {url} @ {start}: {e}")))?;
    // Capture the status BEFORE consuming the body (into_reader moves it).
    let status = response.status();
    let mut bytes = Vec::new();
    response
        .into_reader()
        .read_to_end(&mut bytes)
        .map_err(|e| UpdateError::Network(format!("ranged GET body: {e}")))?;
    match status {
        206 => Ok(RangeResponse::Partial(bytes)),
        200 => Ok(RangeResponse::Full(bytes)),
        status => Err(UpdateError::Network(format!(
            "ranged GET {url}: unexpected status {status}"
        ))),
    }
}

/// Resumable, hash-verified single-file download.
///
/// Contract:
/// - resumes at {@link resume_offset} of `dest` (a hostile/stale partial
///   LARGER than `total` restarts from scratch);
/// - `206 Partial` appends the remainder; `200 Full` restarts from scratch
///   (some servers/CDNs strip `Range:`);
/// - the assembled file MUST match `expected_sha256` and `total` exactly, or
///   the whole thing errors out (nothing partial is ever left trusted —
///   callers treat a lingering partial as scratch space);
/// - progress is reported as `(downloaded, total)` pairs via `on_progress`,
///   with a final call at (total, total). The tauri command
///   `update_download_file` (lib.rs) bridges this onto the webview as
///   `update://download-progress` events.
pub fn download_resumable<P>(
    dest: &Path,
    total: u64,
    expected_sha256: &str,
    mut on_progress: P,
    fetcher: &mut dyn RangeFetcher,
) -> Result<(), UpdateError>
where
    P: FnMut(u64, u64),
{
    if let Some(parent) = dest.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let mut start = resume_offset(dest);
    if start > total {
        // Stale partial from a previous, different download — scratch it.
        fs::write(dest, b"").map_err(|e| UpdateError::Network(format!("truncate {dest:?}: {e}")))?;
        start = 0;
    }
    on_progress(start, total);

    match fetcher.fetch_range(start)? {
        RangeResponse::Partial(rest) => {
            if start + rest.len() as u64 != total {
                return Err(UpdateError::Hash(format!(
                    "ranged download size mismatch: had {start}, got {} more, total {total}",
                    rest.len()
                )));
            }
            use std::io::Write;
            let mut file = fs::OpenOptions::new()
                .append(true)
                .create(true)
                .open(dest)
                .map_err(|e| UpdateError::Network(format!("open {dest:?}: {e}")))?;
            file.write_all(&rest)
                .map_err(|e| UpdateError::Network(format!("append {dest:?}: {e}")))?;
        }
        RangeResponse::Full(all) => {
            if all.len() as u64 != total {
                return Err(UpdateError::Hash(format!(
                    "full download size mismatch: got {} bytes, manifest says {total}",
                    all.len()
                )));
            }
            fs::write(dest, &all)
                .map_err(|e| UpdateError::Network(format!("write {dest:?}: {e}")))?;
        }
    }

    on_progress(total, total);
    verify_path_hash(dest, expected_sha256)
}

/// Convenience wrapper over download streaming for HTTP URLs using `AGENT_DOWNLOAD`.
/// Streams directly from HTTP response reader to disk in 64KB chunks, emitting progress
/// events on each chunk, with connect timeout (15s), read timeout (30s per chunk),
/// and NO overall total transfer timeout.
pub fn download_resumable_http<P>(
    dest: &Path,
    url: &str,
    total: u64,
    expected_sha256: &str,
    mut on_progress: P,
) -> Result<(), UpdateError>
where
    P: FnMut(u64, u64),
{
    use std::io::Write;

    if let Some(parent) = dest.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let mut start = resume_offset(dest);
    if start > total {
        // Stale partial from a previous, different download — scratch it.
        fs::write(dest, b"").map_err(|e| UpdateError::Network(format!("truncate {dest:?}: {e}")))?;
        start = 0;
    }
    on_progress(start, total);

    if start == total {
        if total == 0 || verify_path_hash(dest, expected_sha256).is_ok() {
            on_progress(total, total);
            return Ok(());
        }
        // If hash verification failed on the existing complete file, restart from scratch.
        fs::write(dest, b"").map_err(|e| UpdateError::Network(format!("truncate {dest:?}: {e}")))?;
        start = 0;
        on_progress(0, total);
    }

    assert_https(url)?;
    let response = AGENT_DOWNLOAD
        .get(url)
        .set("Range", &range_header(start))
        .call()
        .map_err(|e| UpdateError::Network(format!("ranged GET {url} @ {start}: {e}")))?;

    let status = response.status();
    let (mut file, mut downloaded) = match status {
        206 => {
            let file = fs::OpenOptions::new()
                .create(true)
                .append(true)
                .open(dest)
                .map_err(|e| UpdateError::Network(format!("open {dest:?}: {e}")))?;
            (file, start)
        }
        200 => {
            let file = fs::OpenOptions::new()
                .create(true)
                .write(true)
                .truncate(true)
                .open(dest)
                .map_err(|e| UpdateError::Network(format!("open {dest:?}: {e}")))?;
            (file, 0)
        }
        status => {
            return Err(UpdateError::Network(format!(
                "ranged GET {url}: unexpected status {status}"
            )))
        }
    };

    let mut reader = response.into_reader();
    let mut buf = [0u8; 64 * 1024];
    loop {
        let n = reader
            .read(&mut buf)
            .map_err(|e| UpdateError::Network(format!("read {url} stream: {e}")))?;
        if n == 0 {
            break;
        }
        file.write_all(&buf[..n])
            .map_err(|e| UpdateError::Network(format!("write {dest:?}: {e}")))?;
        downloaded += n as u64;
        if downloaded > total {
            return Err(UpdateError::Hash(format!(
                "download size exceeded manifest: got at least {downloaded} bytes, manifest says {total}"
            )));
        }
        on_progress(downloaded, total);
    }

    if downloaded != total {
        return Err(UpdateError::Hash(format!(
            "ranged download size mismatch: had {downloaded} bytes, manifest says {total}"
        )));
    }

    file.flush()
        .map_err(|e| UpdateError::Network(format!("flush {dest:?}: {e}")))?;
    drop(file);

    on_progress(total, total);
    verify_path_hash(dest, expected_sha256)
}

/// {@link RangeFetcher} backed by the shared https agent.
struct HttpRangeFetcher {
    url: String,
}

impl RangeFetcher for HttpRangeFetcher {
    fn fetch_range(&mut self, start: u64) -> Result<RangeResponse, UpdateError> {
        fetch_range_http(&self.url, start)
    }
}

// ─── Hot-patch application (O1-19) ───────────────────────────────────────────

/// Reads at most `limit + 1` bytes, so a zip entry that inflates past the size
/// the signed manifest declares (a decompression bomb) is cut off and then fails
/// the caller's exact-size check, instead of filling memory first.
fn read_bounded<R: Read>(reader: &mut R, limit: u64) -> std::io::Result<Vec<u8>> {
    let mut bytes = Vec::new();
    reader.take(limit.saturating_add(1)).read_to_end(&mut bytes)?;
    Ok(bytes)
}

/// Applies a hot-patch bundle (the zip of CHANGED files emitted by
/// `scripts/update-manifest.mjs`, O1-07) plus the target manifest into the
/// INACTIVE slot, returning the slot id. The pointer is not touched —
/// promotion stays an explicit, gated (`O1-06`) flip.
///
/// Fill order, then reconciliation:
/// 1. the inactive slot is cleared (deletions between versions are handled
///    by this — no stale file can survive into the new slot);
/// 2. UNCHANGED files (same path + sha256 + size in `installed` and
///    `target`) are copied from the ACTIVE slot — zero bandwidth;
/// 3. every patch zip entry is verified against the TARGET manifest (path
///    listed, size + sha256 match) BEFORE it is written;
/// 4. any target file with no source (neither unchanged nor in the patch)
///    is a hard error — a truncated bundle can never yield a half-updated
///    slot.
///
/// Callers must verify the patch bundle's OWN sha256 against the
/// `target.patches` entry (via {@link verify_file_hash}) and the manifest's
/// signature before invoking this.
pub fn apply_patch_bundle(
    base_dir: &Path,
    installed: &UpdateManifest,
    target: &UpdateManifest,
    manifest_bytes: &[u8],
    patch_bytes: &[u8],
) -> Result<SlotId, UpdateError> {
    apply_patch_bundle_internal(
        base_dir,
        Some(installed),
        target,
        manifest_bytes,
        patch_bytes,
        &|_| None,
    )
}

/// Core implementation of delta patch application into the inactive slot.
/// Supports reusing unchanged files from the active slot or a fallback resolver
/// (e.g. `app.asset_resolver()` when updating from the bundled first run where no
/// slot manifest exists yet).
pub fn apply_patch_bundle_internal(
    base_dir: &Path,
    installed: Option<&UpdateManifest>,
    target: &UpdateManifest,
    manifest_bytes: &[u8],
    patch_bytes: &[u8],
    fallback_resolver: &dyn Fn(&str) -> Option<Vec<u8>>,
) -> Result<SlotId, UpdateError> {
    let slot = inactive_slot(base_dir)?;
    let dir = slot_dir(base_dir, slot);
    if dir.exists() {
        fs::remove_dir_all(&dir).map_err(|e| UpdateError::Network(format!("clearing slot: {e}")))?;
    }
    fs::create_dir_all(&dir).map_err(|e| UpdateError::Network(format!("creating slot: {e}")))?;

    let mut handled: std::collections::HashSet<String> = std::collections::HashSet::new();

    // 1. Zero-bandwidth reuse of unchanged files from the active slot or bundled fallback.
    let active_dir = slot_dir(base_dir, active_slot(base_dir)?);
    for file in &target.files {
        let is_unchanged = if let Some(prev) = installed {
            prev.files
                .iter()
                .any(|f| f.path == file.path && f.sha256 == file.sha256 && f.size == file.size)
        } else {
            // First run from clean install (no slot manifest yet):
            let src = active_dir.join(&file.path);
            if src.is_file() {
                if let Ok(meta) = src.metadata() {
                    meta.len() == file.size && verify_path_hash(&src, &file.sha256).is_ok()
                } else {
                    false
                }
            } else if let Some(bytes) = fallback_resolver(&file.path) {
                bytes.len() as u64 == file.size && hash_hex(&bytes) == file.sha256
            } else {
                false
            }
        };

        if is_unchanged {
            let src = active_dir.join(&file.path);
            let dest = dir.join(&file.path);
            if let Some(parent) = dest.parent() {
                fs::create_dir_all(parent)
                    .map_err(|e| UpdateError::Network(format!("mkdir {}: {e}", file.path)))?;
            }
            if src.is_file() {
                fs::copy(&src, &dest).map_err(|e| {
                    UpdateError::Parse(format!(
                        "unchanged file {} missing from active slot: {e}",
                        file.path
                    ))
                })?;
                handled.insert(file.path.clone());
            } else if let Some(bytes) = fallback_resolver(&file.path) {
                fs::write(&dest, &bytes).map_err(|e| {
                    UpdateError::Network(format!("writing bundled asset {}: {e}", file.path))
                })?;
                handled.insert(file.path.clone());
            }
        }
    }

    // 2. Patch entries — verify against the target manifest, then write.
    let reader = std::io::Cursor::new(patch_bytes);
    let mut archive = zip::ZipArchive::new(reader)
        .map_err(|e| UpdateError::Parse(format!("patch bundle: {e}")))?;
    for i in 0..archive.len() {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| UpdateError::Parse(format!("patch entry {i}: {e}")))?;
        let name = entry.name().to_string();
        if entry.is_dir() {
            continue;
        }
        if is_unsafe_rel_path(&name) {
            return Err(UpdateError::InvalidInput(format!(
                "unsafe path in patch bundle: {name:?}"
            )));
        }
        let target_file = target
            .files
            .iter()
            .find(|f| f.path == name)
            .ok_or_else(|| {
                UpdateError::Parse(format!(
                    "patch contains {name:?} which is not in the target manifest"
                ))
            })?;
        let bytes = read_bounded(&mut entry, target_file.size)
            .map_err(|e| UpdateError::Parse(format!("patch entry {name}: {e}")))?;
        if bytes.len() as u64 != target_file.size {
            return Err(UpdateError::Hash(format!(
                "patch file {name}: got {} bytes, manifest says {}",
                bytes.len(),
                target_file.size
            )));
        }
        verify_file_hash(&bytes, &target_file.sha256)?;
        let dest = dir.join(&name);
        if let Some(parent) = dest.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| UpdateError::Network(format!("mkdir {name}: {e}")))?;
        }
        fs::write(&dest, &bytes)
            .map_err(|e| UpdateError::Network(format!("write {name}: {e}")))?;
        handled.insert(name);
    }

    // 3. Every target file must have had a source.
    for file in &target.files {
        if !handled.contains(&file.path) {
            return Err(UpdateError::Parse(format!(
                "no source for {}: neither unchanged in the active slot nor present in the patch bundle",
                file.path
            )));
        }
    }

    // The signed manifest rides along verbatim.
    fs::write(slot_manifest_path(base_dir, slot), manifest_bytes)
        .map_err(|e| UpdateError::Network(format!("write slot manifest: {e}")))?;
    Ok(slot)
}

/// Bytes of `rel_path` inside the ACTIVE slot — the serving seam used by the
/// custom URI-scheme protocol (O1-04, `serve_slot_protocol` in `lib.rs`).
///
/// Returns `None` when there is no pointer, the slot has never been filled,
/// the path is unsafe, or the file does not exist — every one of those cases
/// means "fall back to the bundled assets", not "error out the webview".
pub fn lookup_in_active_slot(base_dir: &Path, rel_path: &str) -> Option<Vec<u8>> {
    // The export sets trailingSlash: true (apps/web/next.config.ts), so the
    // webview asks for directory routes WITH the slash ("courses/"). Strip it
    // BEFORE the unsafe-path check: its empty-segment rule would reject every
    // slash route, and the serving seam's hard 404 for complete slots would
    // then break in-app navigation after an OTA update. The root resolves to
    // index.html here too (lib.rs already maps it, this is defense in depth).
    let rel_path = rel_path.trim_end_matches('/');
    let rel_path = if rel_path.is_empty() {
        "index.html"
    } else {
        rel_path
    };
    if is_unsafe_rel_path(rel_path) {
        return None;
    }
    let slot = active_slot(base_dir).ok()?;
    let slot_root = slot_dir(base_dir, slot);
    let target = slot_root.join(rel_path);
    if target.is_file() {
        return fs::read(&target).ok();
    }
    if target.is_dir() {
        let index = target.join("index.html");
        if index.is_file() {
            return fs::read(index).ok();
        }
    }
    let html = slot_root.join(format!("{rel_path}.html"));
    if html.is_file() {
        return fs::read(html).ok();
    }
    None
}

/// True when the active slot carries a complete installed export.
///
/// Both slot-fill paths (`download_to_inactive_slot` and
/// `apply_patch_bundle_internal`) write every manifest file and the slot
/// manifest LAST, so the manifest's presence marks the slot as complete.
/// The serving seam (`serve_slot_protocol` in lib.rs) uses this to decide
/// whether a lookup miss means "file deleted in the current build" (complete
/// slot → 404) or "no OTA payload installed yet" (incomplete/absent slot →
/// fall back to the bundled export). Without the distinction, the bundle
/// fallback resurrects files the new build deliberately removed.
pub fn active_slot_is_complete(base_dir: &Path) -> bool {
    match active_slot(base_dir) {
        Ok(slot) => slot_manifest_path(base_dir, slot).is_file(),
        Err(_) => false,
    }
}

// ─── Signature-verified manifest registry ───────────────────────────────────

/// Manifests whose minisign signature this process has verified, plus the APK
/// hashes they list. The webview hands manifests and hashes back to later
/// commands (`update_apply_delta_patch`, `update_download_android_apk`); without
/// this check a compromised webview could skip `update_fetch_verified_manifest`
/// and have the native layer promote an unsigned payload into the served slot.
#[derive(Default)]
struct VerifiedRegistry {
    manifests: Vec<serde_json::Value>,
    /// (lowercase sha256, size) of every APK listed by a verified manifest.
    apks: Vec<(String, u64)>,
}

impl VerifiedRegistry {
    const MAX_ENTRIES: usize = 8;

    fn remember(&mut self, manifest: &UpdateManifest) {
        let Ok(value) = serde_json::to_value(manifest) else {
            return;
        };
        if !self.manifests.contains(&value) {
            if self.manifests.len() >= Self::MAX_ENTRIES {
                self.manifests.remove(0);
            }
            self.manifests.push(value);
        }
        if let Some(pkgs) = &manifest.android_packages {
            for pkg in pkgs.values() {
                let entry = (pkg.sha256.to_ascii_lowercase(), pkg.size);
                if !self.apks.contains(&entry) {
                    if self.apks.len() >= Self::MAX_ENTRIES * 4 {
                        self.apks.remove(0);
                    }
                    self.apks.push(entry);
                }
            }
        }
    }

    fn manifest_is_verified(&self, manifest: &UpdateManifest) -> bool {
        serde_json::to_value(manifest)
            .map(|v| self.manifests.contains(&v))
            .unwrap_or(false)
    }

    #[cfg(any(target_os = "android", test))]
    fn apk_is_verified(&self, sha256: &str, size: u64) -> bool {
        self.apks.contains(&(sha256.to_ascii_lowercase(), size))
    }
}

static VERIFIED: LazyLock<std::sync::Mutex<VerifiedRegistry>> =
    LazyLock::new(|| std::sync::Mutex::new(VerifiedRegistry::default()));

// ─── App integration (commands + the lhslot serving seam) ────────────────────

/// True when `p` is an absolute path lexically inside `base` with no `.`/`..`
/// components. `Path::starts_with` alone is not enough: `<base>/../x` keeps its
/// `..` component and still "starts with" `<base>`, so a webview-supplied path
/// could climb out of the updates dir.
fn path_within(base: &Path, p: &Path) -> bool {
    use std::path::Component;
    p.is_absolute()
        && p.starts_with(base)
        && !p
            .components()
            .any(|c| matches!(c, Component::ParentDir | Component::CurDir))
}

/// File-name prefix reserved for APKs written by `update_download_android_apk`
/// (the only path that checks the hash against a signature-verified manifest).
const APK_FILE_PREFIX: &str = "android-update-";

/// True when `p` has no usable file name or uses the APK-downloader prefix.
fn is_reserved_download_name(p: &Path) -> bool {
    p.file_name()
        .and_then(|n| n.to_str())
        .map(|n| n.starts_with(APK_FILE_PREFIX))
        .unwrap_or(true)
}

/// True when the manifest itself lists this exact patch artifact.
fn patch_is_listed(m: &UpdateManifest, url: &str, sha256: &str, size: u64) -> bool {
    m.patches
        .iter()
        .any(|p| p.url == url && p.sha256 == sha256 && p.size == size)
}

/// True when `p` is exactly a file the APK downloader writes:
/// `<base>/android-update-<sha prefix>.apk`, directly inside the updates dir.
#[cfg(any(target_os = "android", test))]
fn is_update_apk_path(base: &Path, p: &Path) -> bool {
    let name_ok = p
        .file_name()
        .and_then(|n| n.to_str())
        .map(|n| n.starts_with(APK_FILE_PREFIX) && n.ends_with(".apk"))
        .unwrap_or(false);
    name_ok && path_within(base, p) && p.parent() == Some(base)
}

/// Updates base dir under app data: `<app_data_dir>/updates` (A/B slots plus
/// the atomic pointer file). Lives here (not lib.rs) so the slot commands and
/// the lhslot protocol share one definition.
pub fn slot_updates_dir(app: &tauri::AppHandle) -> PathBuf {
    use tauri::Manager;
    app.path()
        .app_data_dir()
        .map(|dir| dir.join("updates"))
        .unwrap_or_else(|_| std::env::temp_dir().join("learning-hub-updates"))
}

/// The running app's slot identity: shell version plus the web export bundled
/// INTO it — read through the asset resolver, never from a slot, because the
/// whole point is to describe what this build shipped, not what it inherited.
///
/// Both halves are cheap: `version.json` is a few bytes, `index.html` is the
/// export's entry point. Together they change on every CI build (the stamp in
/// `version.json`) and on any export whose entry point changed (the
/// fingerprint), so an APK that ships a different bundle can never match a
/// payload stamped by the build it replaced.
pub fn shell_identity(app: &tauri::AppHandle) -> SlotOwner {
    use tauri::Manager;
    let resolver = app.asset_resolver();
    let bundle_version = resolver
        .get("version.json".to_string())
        .and_then(|asset| serde_json::from_slice::<serde_json::Value>(asset.bytes()).ok())
        .and_then(|doc| {
            doc.get("version")
                .and_then(|v| v.as_str())
                .map(|v| v.to_string())
        });
    let bundle_fingerprint = resolver
        .get("index.html".to_string())
        .map(|asset| hash_hex(asset.bytes()));
    SlotOwner {
        shell_version: app.package_info().version.to_string(),
        bundle_version,
        bundle_fingerprint,
    }
}

// ─── Android sideload bridge (O1-13) ────────────────────────────────────────
//
// The Rust side of the Android OTA path: the webview's client service
// downloads + hash-verifies a per-ABI APK through `update_download_file`,
// then installs it through the Kotlin `MaxUpdatePlugin` (PackageInstaller +
// consent flow) via the commands below. Android-only — compiled out
// elsewhere.

/// Managed handle to the Kotlin `MaxUpdatePlugin` registered at setup
/// (`max_update_plugin`). Android-only; the sideload commands reach the
/// PackageInstaller flow through it.
#[cfg(target_os = "android")]
#[derive(Clone)]
struct MaxUpdateAndroid(tauri::plugin::PluginHandle<tauri::Wry>);

/// Registers the app-local Kotlin plugin (`gen/android/.../MaxUpdatePlugin.kt`,
/// package `dev.learninghub.app`) so its PackageInstaller commands are
/// reachable from Rust. Android-only — compiled out elsewhere.
#[cfg(target_os = "android")]
pub fn max_update_plugin() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    tauri::plugin::Builder::<tauri::Wry>::new("max-update")
        .setup(|app, api| {
            use tauri::Manager;
            let handle =
                api.register_android_plugin("dev.learninghub.app", "MaxUpdatePlugin")?;
            app.manage(MaxUpdateAndroid(handle));
            Ok(())
        })
        .build()
}

/// Android device facts for the sideload flow (O1-13): the device's primary
/// ABI (per-ABI APK pick), SDK level and whether the user has already granted
/// the per-app "install unknown apps" consent. Other hosts answer with a
/// clean error — the client service only calls this on Android.
#[tauri::command]
pub async fn update_android_device_info(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<MaxUpdateAndroid>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>("deviceInfo", ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Err("sideload updates are Android-only".to_string())
    }
}

/// Installs a downloaded, sha256-verified per-ABI APK (O1-13). `apk_path` must
/// be a file the Rust downloader produced (confined to the updates dir).
///
/// Never silent: when the per-app "install unknown apps" grant is missing, the
/// Kotlin side opens the system consent screen and resolves
/// `{ consentRequired: true }` (the UI explains and lets the user re-tap);
/// after consent, `{ committed: true }` once the PackageInstaller session is
/// committed — the SYSTEM installer dialog is the final consent stage.
#[tauri::command]
pub async fn update_install_android_apk(
    app: tauri::AppHandle,
    apk_path: String,
) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        // Only the APK the downloader wrote (sha256-verified, inside the
        // updates dir) may reach the installer, never an arbitrary path.
        if !is_update_apk_path(&slot_updates_dir(&app), Path::new(&apk_path)) {
            return Err("apk_path must be a downloaded update APK".to_string());
        }
        let state = app.state::<MaxUpdateAndroid>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>(
                "installApk",
                serde_json::json!({ "apkPath": apk_path }),
            )
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, apk_path);
        Err("sideload updates are Android-only".to_string())
    }
}

/// The webview reports it is up and serving (O1-05) — invoked once after the
/// frontend mounts. Resets the boot-confirm counter of the active slot so a
/// healthy boot never accumulates toward rollback. The client service wires
/// this into its mount flow (apps/web/src/lib/updates.ts).
#[tauri::command]
pub fn update_confirm_boot_ready(app: tauri::AppHandle) -> Result<(), String> {
    confirm_boot_ready(&slot_updates_dir(&app)).map_err(|e| e.to_string())
}

/// Resumable ranged download of one update artifact (O1-16), run from the
/// webview's client service. Progress is emitted to ALL windows as
/// `update://download-progress` events (`{ downloaded, total }`) so the
/// update banner can show a live bar (O1-15/O1-27).
///
/// Defense in depth: `dest` must live inside `<app_data_dir>/updates` — the
/// webview cannot aim this command at arbitrary filesystem paths.
#[tauri::command]
pub fn update_download_file(
    app: tauri::AppHandle,
    url: String,
    dest: String,
    total: u64,
    expected_sha256: String,
) -> Result<(), String> {
    use tauri::Emitter;

    let base = slot_updates_dir(&app);
    let dest_path = std::path::PathBuf::from(&dest);
    if !path_within(&base, &dest_path) {
        return Err(format!(
            "update download destination must live under {base:?}"
        ));
    }
    // The generic downloader must not be able to mint a file the installer
    // gate trusts: those names come only from `update_download_android_apk`.
    if is_reserved_download_name(&dest_path) {
        return Err("destination file name is reserved for verified APK downloads".to_string());
    }
    let handle = app.clone();
    download_resumable_http(
        &dest_path,
        &url,
        total,
        &expected_sha256,
        move |downloaded, total| {
            let _ = handle.emit(
                "update://download-progress",
                serde_json::json!({ "downloaded": downloaded, "total": total }),
            );
        },
    )
    .map_err(|e| e.to_string())
}

// ─── Verified manifest fetch + Android APK download (O1-13 wiring) ───────────

/// The committed updater public key (O1-09): `base64(minisign .pub text)`.
/// Embedded at compile time so verification needs no runtime config and can
/// never be pointed at an attacker-supplied key.
const UPDATE_PUB_KEY: &str = include_str!("../keys/lh-update.key.pub");

/// Fetches the channel manifest and verifies its Ed25519 minisign signature
/// against the embedded public key BEFORE returning it (design law: a manifest
/// whose signature does not verify is hostile, never used). The webview calls
/// this to turn a pointer offer into a concrete, sized update offer.
///
/// Synchronous on purpose: the blocking HTTP agent runs on Tauri's blocking
/// command pool, never on the async runtime. Returns the manifest as JSON
/// (camelCase, matching `updateManifestSchema`), including `androidPackages`
/// and `fullPackageSize` when the manifest carries them.
#[tauri::command]
pub fn update_fetch_verified_manifest(manifest_url: String) -> Result<serde_json::Value, String> {
    assert_https(&manifest_url).map_err(|e| e.to_string())?;
    let json = http_get(&manifest_url).map_err(|e| e.to_string())?;
    let signature = http_get(&format!("{manifest_url}.sig")).map_err(|e| e.to_string())?;
    verify_manifest_signature(json.as_bytes(), signature.trim(), UPDATE_PUB_KEY.trim())
        .map_err(|e| e.to_string())?;
    let manifest = parse_manifest(&json).map_err(|e| e.to_string())?;
    if let Ok(mut reg) = VERIFIED.lock() {
        reg.remember(&manifest);
    }
    serde_json::to_value(&manifest).map_err(|e| e.to_string())
}

/// Default pointer host URL when not specified.
pub const DEFAULT_POINTER_BASE: &str =
    "https://github.com/Agono0/learning-hub/releases/download/channel-pointers";

/// Tauri command to fetch the channel pointer directly using native Rust networking (`ureq`).
/// Returns the pointer as JSON matching `updatePointerSchema`.
#[tauri::command]
pub fn update_fetch_channel_pointer(channel: Option<String>) -> Result<serde_json::Value, String> {
    let chan = match channel.as_deref().unwrap_or("nightly") {
        "nightly" => UpdateChannel::Nightly,
        "beta" => UpdateChannel::Beta,
        "stable" => UpdateChannel::Stable,
        other => return Err(format!("unknown channel: {other}")),
    };
    let pointer = fetch_pointer(DEFAULT_POINTER_BASE, chan).map_err(|e| e.to_string())?;
    serde_json::to_value(&pointer).map_err(|e| e.to_string())
}

/// Downloads a full Android APK into the updates dir (sha256 + size verified,
/// resumable) and returns its absolute path for `update_install_android_apk`.
/// The destination is keyed by the artifact's sha256 so a stale partial from a
/// DIFFERENT build can never poison this download, while a retry of the SAME
/// build resumes where it left off. Progress rides `update://download-progress`.
///
/// Android-only: other hosts answer with a clean error (the client only calls
/// this on the sideload path).
#[tauri::command]
pub fn update_download_android_apk(
    app: tauri::AppHandle,
    url: String,
    expected_sha256: String,
    total: u64,
) -> Result<String, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Emitter;
        if !VERIFIED
            .lock()
            .map(|reg| reg.apk_is_verified(&expected_sha256, total))
            .unwrap_or(false)
        {
            return Err("APK hash and size are not in a signature-verified manifest".to_string());
        }
        let base = slot_updates_dir(&app);
        let _ = fs::create_dir_all(&base);
        let suffix = if expected_sha256.len() >= 12 {
            &expected_sha256[..12]
        } else {
            "unknown"
        };
        let dest = base.join(format!("android-update-{suffix}.apk"));
        let handle = app.clone();
        download_resumable_http(
            &dest,
            &url,
            total,
            &expected_sha256,
            move |downloaded, total| {
                let _ = handle.emit(
                    "update://download-progress",
                    serde_json::json!({ "downloaded": downloaded, "total": total }),
                );
            },
        )
        .map_err(|e| e.to_string())?;
        Ok(dest.to_string_lossy().to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, url, expected_sha256, total);
        Err("Android APK updates are Android-only".to_string())
    }
}

/// Applies a delta patch bundle into the inactive slot (A/B slot update) and
/// promotes it to active so it serves on next restart.
/// Emits download progress events (`update://download-progress`) so the banner
/// shows live download progress.
#[tauri::command]
pub fn update_apply_delta_patch(
    app: tauri::AppHandle,
    target_manifest: serde_json::Value,
    patch_url: String,
    patch_sha256: String,
    patch_size: u64,
) -> Result<(), String> {
    use tauri::Emitter;

    let target: UpdateManifest =
        serde_json::from_value(target_manifest).map_err(|e| format!("parse target manifest: {e}"))?;
    if !VERIFIED
        .lock()
        .map(|reg| reg.manifest_is_verified(&target))
        .unwrap_or(false)
    {
        return Err("target manifest was not signature-verified by this app".to_string());
    }
    // The patch must be one the verified manifest lists (url, hash and size),
    // not just any artifact the webview names.
    if !patch_is_listed(&target, &patch_url, &patch_sha256, patch_size) {
        return Err("patch is not listed in the verified manifest".to_string());
    }
    let manifest_bytes = serde_json::to_vec_pretty(&target)
        .map_err(|e| format!("serialize target manifest: {e}"))?;

    let base = slot_updates_dir(&app);
    let _ = fs::create_dir_all(&base);

    let suffix = if patch_sha256.len() >= 12 {
        &patch_sha256[..12]
    } else {
        "unknown"
    };
    let patch_path = base.join(format!("patch-{suffix}.zip"));

    let handle = app.clone();
    download_resumable_http(
        &patch_path,
        &patch_url,
        patch_size,
        &patch_sha256,
        move |downloaded, total| {
            let _ = handle.emit(
                "update://download-progress",
                serde_json::json!({ "downloaded": downloaded, "total": total }),
            );
        },
    )
    .map_err(|e| format!("download patch: {e}"))?;

    let patch_bytes = fs::read(&patch_path).map_err(|e| format!("read patch file: {e}"))?;

    // Look for currently installed manifest if present in active slot
    let active = active_slot(&base).map_err(|e| e.to_string())?;
    let installed_path = slot_manifest_path(&base, active);
    let installed_manifest: Option<UpdateManifest> = if installed_path.exists() {
        fs::read_to_string(&installed_path)
            .ok()
            .and_then(|s| parse_manifest(&s).ok())
    } else {
        None
    };

    // Apply patch bundle to inactive slot
    apply_patch_bundle_internal(
        &base,
        installed_manifest.as_ref(),
        &target,
        &manifest_bytes,
        &patch_bytes,
        &|rel| app.asset_resolver().get(rel.to_string()).map(|a| a.bytes().to_vec()),
    )
    .map_err(|e| format!("apply patch bundle: {e}"))?;

    // Promote the inactive slot to active, stamped with the app version that
    // staged it (slot ownership): a later APK/installer update then knows this
    // payload is not its own and drops it instead of serving it forever.
    promote_inactive_slot_owned(&base, &shell_identity(&app))
        .map_err(|e| format!("promote slot: {e}"))?;

    // Clean up temporary patch zip
    let _ = fs::remove_file(&patch_path);

    Ok(())
}

/// Returns the current slot status (`SlotStatus`) containing active/inactive slot
/// IDs and their installed versions (if any).
#[tauri::command]
pub fn update_get_slot_status(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    let base = slot_updates_dir(&app);
    let mut status = list_current(&base).map_err(|e| e.to_string())?;
    if status.active_version.is_none() {
        if let Some(asset) = app.asset_resolver().get("version.json".to_string()) {
            if let Ok(val) = serde_json::from_slice::<serde_json::Value>(asset.bytes()) {
                if let Some(v) = val.get("version").and_then(|x| x.as_str()) {
                    status.active_version = Some(v.to_string());
                }
            }
        }
    }
    serde_json::to_value(&status).map_err(|e| e.to_string())
}

// ─── Tests (known-key fixture, no network) ───────────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;

    /// Exact `manifest.json` bytes of the fixture (2-space indented JSON).
    const FIXTURE_MANIFEST: &str = r#"{
  "manifestVersion": 1,
  "channel": "nightly",
  "version": "nightly-20261122-abc1234",
  "buildSha": "abc1234",
  "createdAt": "2026-11-22T10:00:00.000Z",
  "minNativeVersion": "0.1.0",
  "requiresNative": false,
  "files": [
    {
      "path": "index.html",
      "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
      "size": 1024
    }
  ],
  "patches": [],
  "fullPackageUrl": "https://github.com/learning-hub/releases/download/nightly-20261122-abc1234/app.zip"
}"#;

    /// Minisign public key for the fixture keypair — the standard two-line
    /// `.pub` text (the same shape committed to `tauri.conf.json`, O1-09).
    /// Generated once with the tauri CLI signer; see docs/updates.md key
    /// ceremony.
    const FIXTURE_PK: &str = "untrusted comment: minisign public key: B0614820E4A80475\nRWR1BKjkIEhhsKddsXxgh1RluoDMGCykFhJ76UKKW9BEar0+cwQnNyJZ";

    /// Minisign signature over the EXACT FIXTURE_MANIFEST bytes — the
    /// four-line `.sig` text the tauri CLI signer emits (pre-hashed "ED"
    /// mode: untrusted comment + signature line + trusted comment + global
    /// signature). Generated once with the fixture private key; see
    /// docs/updates.md key ceremony.
    const FIXTURE_SIG: &str = "untrusted comment: signature from tauri secret key\nRUR1BKjkIEhhsKIa04m6KlrzJu1Vdz1mWkMKSWZ9krSXBKKVUOHft08o98R8atxLaYqEAbRsnZFxeUOwVly93zKZfPeQE7sZpAo=\ntrusted comment: timestamp:1795386286\tfile:fixture_manifest.json\n3F0t4sxo05xJia/rER6T5Y8KQRgV2YmZpJEssEedYqyRROUool5jKc4TwJzUprPqjpxGp/f63GC/90/mqVJbDQ==";

    /// The nightly signer's WIRE form of [`FIXTURE_SIG`] — the `.sig` release
    /// asset is `base64(minisign text)`; the verifier unwraps that layer.
    const FIXTURE_SIG_WIRE: &str = "dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZSBmcm9tIHRhdXJpIHNlY3JldCBrZXkKUlVSMUJLamtJRWhoc0tJYTA0bTZLbHJ6SnUxVmR6MW1Xa01LU1daOWtyU1hCS0tWVU9IZnQwOG85OFI4YXR4TGFZcUVBYlJzblpGeGVVT3dWbHk5M3pLWmZQZVFFN3NacEFvPQp0cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzk1Mzg2Mjg2CWZpbGU6Zml4dHVyZV9tYW5pZmVzdC5qc29uCjNGMHQ0c3hvMDV4SmlhL3JFUjZUNVk4S1FSZ1YyWW1acEpFc3NFZWRZcXlSUk9Vb29sNWpLYzRUd0p6VXByUHFqcHhHcC9mNjNHQy85MC9tcVZKYkRRPT0K";

    /// sha256 of FIXTURE_MANIFEST bytes (lowercase hex).
    const FIXTURE_SHA: &str = "fe9915390cf041ef51e75e9ad54c3f36441a869c06f196d90efce82c609cbec6";

    #[test]
    fn parses_pointer_contract() {
        let json = r#"{
          "channel": "nightly",
          "version": "nightly-20261122-abc1234",
          "manifestUrl": "https://example.com/manifest.json",
          "publishedAt": "2026-11-22T10:00:00.000Z",
          "notes": "hello"
        }"#;
        let pointer = parse_pointer(json).expect("pointer parses");
        assert_eq!(pointer.channel, UpdateChannel::Nightly);
        assert_eq!(pointer.version, "nightly-20261122-abc1234");
        assert_eq!(pointer.manifest_url, "https://example.com/manifest.json");
        assert_eq!(pointer.notes.as_deref(), Some("hello"));
    }

    #[test]
    fn parses_manifest_contract_and_enforces_version_guard() {
        let manifest = parse_manifest(FIXTURE_MANIFEST).expect("manifest parses");
        assert_eq!(manifest.manifest_version, 1);
        assert_eq!(manifest.files.len(), 1);
        assert_eq!(manifest.files[0].path, "index.html");
        assert!(manifest.patches.is_empty());

        let v2 = FIXTURE_MANIFEST.replace("\"manifestVersion\": 1", "\"manifestVersion\": 2");
        assert!(matches!(parse_manifest(&v2), Err(UpdateError::Parse(_))));
    }

    #[test]
    fn parses_optional_android_packages_and_full_size() {
        // Older manifests (the fixture) carry neither field → both None.
        let bare = parse_manifest(FIXTURE_MANIFEST).expect("bare manifest parses");
        assert!(bare.android_packages.is_none());
        assert!(bare.full_package_size.is_none());

        // Additive fields parse when present and round-trip as camelCase JSON.
        let with_extras = FIXTURE_MANIFEST.replace(
            "\"fullPackageUrl\": \"https://github.com/learning-hub/releases/download/nightly-20261122-abc1234/app.zip\"",
            "\"fullPackageUrl\": \"https://github.com/learning-hub/releases/download/nightly-20261122-abc1234/app.zip\",\n  \"fullPackageSize\": 13768255,\n  \"androidPackages\": {\n    \"android-arm64-v8a\": { \"url\": \"https://github.com/learning-hub/releases/download/nightly-20261122-abc1234/Learning-HUB-arm64-v8a.apk\", \"sha256\": \"0000000000000000000000000000000000000000000000000000000000000000\", \"size\": 52428800 }\n  }",
        );
        let manifest = parse_manifest(&with_extras).expect("manifest with extras parses");
        assert_eq!(manifest.full_package_size, Some(13768255));
        // `as_ref` — the assertion below still needs `manifest` whole for the
        // JSON round-trip check.
        let packages = manifest
            .android_packages
            .as_ref()
            .expect("android packages present");
        let arm64 = packages.get("android-arm64-v8a").expect("arm64 entry");
        assert_eq!(arm64.size, 52428800);
        let json = serde_json::to_value(&manifest).expect("serializes");
        assert_eq!(json["fullPackageSize"], 13768255);
        assert!(json["androidPackages"]["android-arm64-v8a"]["url"].is_string());
    }

    #[test]
    fn verifies_known_key_signature() {
        verify_manifest_signature(FIXTURE_MANIFEST.as_bytes(), FIXTURE_SIG, FIXTURE_PK)
            .expect("fixture signature must verify");
    }

    #[test]
    fn verifies_wire_format_signature_after_base64_unwrap() {
        // The nightly CI signer (O1-08) uploads `.sig` assets wrapped in one
        // layer of base64 — the verifier must unwrap it before parsing.
        verify_manifest_signature(FIXTURE_MANIFEST.as_bytes(), FIXTURE_SIG_WIRE, FIXTURE_PK)
            .expect("wire-format signature must verify after the base64 unwrap");
    }

    #[test]
    fn base64_decoder_handles_known_vectors_and_rejects_garbage() {
        assert_eq!(base64_decode("SGVsbG8=").as_deref(), Some(b"Hello".as_slice()));
        assert_eq!(base64_decode("dW50cnVzdGVk").as_deref(), Some(b"untrusted".as_slice()));
        assert_eq!(base64_decode(""), Some(Vec::new()));
        assert_eq!(base64_decode("not base64!"), None);
        assert_eq!(base64_decode("a=b"), None);
    }

    #[test]
    fn rejects_tampered_manifest() {
        let tampered = FIXTURE_MANIFEST.replace("nightly-20261122-abc1234", "nightly-20261122-ffff000");
        assert!(matches!(
            verify_manifest_signature(tampered.as_bytes(), FIXTURE_SIG, FIXTURE_PK),
            Err(UpdateError::Signature(_))
        ));
    }

    #[test]
    fn rejects_wrong_public_key() {
        // A different valid Ed25519 minisign public key must not verify
        // (key-id mismatch inside the minisign verification).
        let other_pk = "untrusted comment: minisign public key: FC05B4E023917F73\nRWRzf5Ej4LQF/CWvi6+W1tWuMemMXWnWXWp9qxyVqM2JMm8r5L1JewQm";
        assert!(matches!(
            verify_manifest_signature(FIXTURE_MANIFEST.as_bytes(), FIXTURE_SIG, other_pk),
            Err(UpdateError::Signature(_))
        ));
    }

    #[test]
    fn verifies_and_rejects_file_hashes() {
        let data = FIXTURE_MANIFEST.as_bytes();
        verify_file_hash(data, FIXTURE_SHA).expect("hash must match");
        assert!(matches!(
            verify_file_hash(data, &"0".repeat(64)),
            Err(UpdateError::Hash(_))
        ));
        // Malformed digests are invalid input, not hash mismatches.
        assert!(matches!(
            verify_file_hash(data, &FIXTURE_SHA.to_uppercase()),
            Err(UpdateError::InvalidInput(_))
        ));
        assert!(matches!(
            verify_file_hash(data, "abc"),
            Err(UpdateError::InvalidInput(_))
        ));
    }

    #[test]
    fn hash_hex_is_lowercase_sha256() {
        assert_eq!(hash_hex(b""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
        assert_eq!(hash_hex(b"abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    }

    #[test]
    fn https_only_enforced_before_fetch() {
        assert!(assert_https("https://example.com/nightly.json").is_ok());
        assert!(assert_https("http://example.com/nightly.json").is_err());
        assert!(assert_https("file:///etc/passwd").is_err());
        assert!(assert_https("not a url").is_err());
    }

    #[test]
    fn pointer_file_names_match_channels() {
        assert_eq!(UpdateChannel::Nightly.pointer_file(), "nightly.json");
        assert_eq!(UpdateChannel::Beta.pointer_file(), "beta.json");
        assert_eq!(UpdateChannel::Stable.pointer_file(), "stable.json");
    }
}

// ─── A/B slot tests (O1-03) ──────────────────────────────────────────────────

#[cfg(test)]
mod slot_tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};

    static TMP_COUNTER: AtomicUsize = AtomicUsize::new(0);

    /// Unique per-test base dir under the OS temp dir.
    fn temp_base() -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "lh-update-o1-03-{}-{}",
            std::process::id(),
            TMP_COUNTER.fetch_add(1, Ordering::Relaxed)
        ));
        fs::create_dir_all(&dir).expect("create temp base dir");
        dir
    }

    fn file_entry(path: &str, content: &[u8]) -> UpdateFile {
        UpdateFile {
            path: path.to_string(),
            sha256: hash_hex(content),
            size: content.len() as u64,
        }
    }

    fn test_manifest(files: Vec<UpdateFile>) -> (UpdateManifest, Vec<u8>) {
        let manifest = UpdateManifest {
            manifest_version: 1,
            channel: UpdateChannel::Nightly,
            version: "nightly-20261123-f00ba12".to_string(),
            build_sha: "f00ba12".to_string(),
            created_at: "2026-11-23T10:00:00.000Z".to_string(),
            min_native_version: "0.1.0".to_string(),
            requires_native: false,
            files,
            patches: vec![],
            full_package_url: "https://example.com/releases/app.zip".to_string(),
            // Optional/additive fields — absence is the older-manifest case
            // these fixtures model, so both stay `None`.
            full_package_size: None,
            android_packages: None,
        };
        let bytes =
            serde_json::to_vec(&manifest).expect("serialize test manifest");
        (manifest, bytes)
    }

    #[test]
    fn pointer_defaults_to_slot_a_and_flips_atomically() {
        let base = temp_base();
        // First run: no pointer file — A active, B is the download target.
        assert_eq!(active_slot(&base).unwrap(), SlotId::A);
        assert_eq!(inactive_slot(&base).unwrap(), SlotId::B);
        // Flip — and flip again over an existing pointer (Windows rename path).
        assert_eq!(promote_inactive_slot(&base).unwrap(), SlotId::B);
        assert_eq!(active_slot(&base).unwrap(), SlotId::B);
        assert_eq!(promote_inactive_slot(&base).unwrap(), SlotId::A);
        // Atomic write leaves no tmp file behind.
        assert!(!pointer_path(&base).with_extension("json.tmp").exists());
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn download_fills_inactive_slot_and_list_current_reports_versions() {
        let base = temp_base();
        let (manifest, manifest_bytes) = test_manifest(vec![
            file_entry("index.html", b"<html>hi</html>"),
            file_entry("_next/static/app.js", b"console.log(1)"),
        ]);
        let slot = download_to_inactive_slot(
            &base,
            &manifest,
            &manifest_bytes,
            "https://example.com/rel",
            |f| {
                Ok(match f.path.as_str() {
                    "index.html" => b"<html>hi</html>".to_vec(),
                    _ => b"console.log(1)".to_vec(),
                })
            },
        )
        .expect("download succeeds");
        assert_eq!(slot, SlotId::B);
        assert!(slot_dir(&base, SlotId::B).join("index.html").exists());
        assert_eq!(
            fs::read(slot_dir(&base, SlotId::B).join("_next/static/app.js")).unwrap(),
            b"console.log(1)"
        );
        // The signed manifest is stored verbatim in the slot.
        assert_eq!(fs::read(slot_manifest_path(&base, SlotId::B)).unwrap(), manifest_bytes);
        // A download NEVER flips the pointer by itself.
        assert_eq!(active_slot(&base).unwrap(), SlotId::A);

        let status = list_current(&base).unwrap();
        assert_eq!(status.active, SlotId::A);
        assert_eq!(status.inactive, SlotId::B);
        assert_eq!(status.active_version, None);
        assert_eq!(
            status.inactive_version.as_deref(),
            Some("nightly-20261123-f00ba12")
        );

        // Promotion makes the new build current; the old slot becomes empty.
        assert_eq!(promote_inactive_slot(&base).unwrap(), SlotId::B);
        let status = list_current(&base).unwrap();
        assert_eq!(status.active_version.as_deref(), Some("nightly-20261123-f00ba12"));
        assert_eq!(status.inactive_version, None);
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn download_rejects_tampered_file_and_keeps_pointer() {
        let base = temp_base();
        let (manifest, manifest_bytes) = test_manifest(vec![file_entry("index.html", b"good")]);
        let err = download_to_inactive_slot(
            &base,
            &manifest,
            &manifest_bytes,
            "https://example.com/rel",
            |_| Ok(b"evil".to_vec()),
        )
        .unwrap_err();
        assert!(matches!(err, UpdateError::Hash(_)));
        // Pointer untouched, no slot manifest written on failure.
        assert_eq!(active_slot(&base).unwrap(), SlotId::A);
        assert!(!slot_manifest_path(&base, SlotId::B).exists());
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn download_rejects_size_mismatch() {
        let base = temp_base();
        let (manifest, manifest_bytes) = test_manifest(vec![UpdateFile {
            path: "a.txt".to_string(),
            sha256: hash_hex(b"good"),
            size: 4,
        }]);
        let err = download_to_inactive_slot(
            &base,
            &manifest,
            &manifest_bytes,
            "https://example.com/rel",
            |_| Ok(b"good!".to_vec()), // 5 bytes — manifest says 4
        )
        .unwrap_err();
        assert!(matches!(err, UpdateError::Hash(_)));
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn download_rejects_unsafe_paths() {
        let base = temp_base();
        for evil in ["../evil.txt", "/etc/passwd", "a\\b", "a//b", ""] {
            let (manifest, manifest_bytes) = test_manifest(vec![UpdateFile {
                path: evil.to_string(),
                sha256: hash_hex(b"x"),
                size: 1,
            }]);
            assert!(
                matches!(
                    download_to_inactive_slot(
                        &base,
                        &manifest,
                        &manifest_bytes,
                        "https://example.com/rel",
                        |_| Ok(b"x".to_vec()),
                    ),
                    Err(UpdateError::InvalidInput(_))
                ),
                "path {evil:?} must be rejected"
            );
        }
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn safe_rel_paths_are_accepted() {
        assert!(!is_unsafe_rel_path("_next/static/chunk.js"));
        assert!(!is_unsafe_rel_path("index.html"));
        assert!(is_unsafe_rel_path(".."));
        assert!(is_unsafe_rel_path("."));
        assert!(is_unsafe_rel_path("C:\\evil"));
    }

    #[test]
    fn files_base_url_strips_manifest_segment() {
        assert_eq!(
            files_base_url("https://example.com/rel/manifest.json").unwrap(),
            "https://example.com/rel"
        );
        assert!(files_base_url("https://example.com/other.json").is_err());
        assert!(files_base_url("http://example.com/manifest.json").is_err());
    }

    #[test]
    fn active_slot_lookup_serves_promoted_files_and_falls_back_to_none() {
        let base = temp_base();
        // First run: no slots on disk — every lookup falls back (None).
        assert_eq!(lookup_in_active_slot(&base, "index.html"), None);
        assert_eq!(lookup_in_active_slot(&base, "../escape"), None);

        let (manifest, manifest_bytes) = test_manifest(vec![
            file_entry("index.html", b"slotted"),
            file_entry("courses/index.html", b"courses-slotted"),
            file_entry("review.html", b"review-slotted"),
        ]);
        download_to_inactive_slot(
            &base,
            &manifest,
            &manifest_bytes,
            "https://example.com/rel",
            |f| {
                Ok(match f.path.as_str() {
                    "index.html" => b"slotted".to_vec(),
                    "courses/index.html" => b"courses-slotted".to_vec(),
                    "review.html" => b"review-slotted".to_vec(),
                    _ => b"".to_vec(),
                })
            },
        )
        .unwrap();
        // Still bundled (download targets the INACTIVE slot): None.
        assert_eq!(lookup_in_active_slot(&base, "index.html"), None);
        // After promotion the active slot serves the new bytes.
        promote_inactive_slot(&base).unwrap();
        assert_eq!(
            lookup_in_active_slot(&base, "index.html"),
            Some(b"slotted".to_vec())
        );
        // Directory fallback: "courses" -> "courses/index.html"
        assert_eq!(
            lookup_in_active_slot(&base, "courses"),
            Some(b"courses-slotted".to_vec())
        );
        // Extensionless HTML fallback: "review" -> "review.html"
        assert_eq!(
            lookup_in_active_slot(&base, "review"),
            Some(b"review-slotted".to_vec())
        );
        assert_eq!(lookup_in_active_slot(&base, "missing.html"), None);
        assert_eq!(lookup_in_active_slot(&base, "../evil"), None);
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn lookup_resolves_trailing_slash_routes_to_directory_index() {
        // Regression: the export runs trailingSlash: true, so the webview
        // requests "courses/" — the empty-segment path rule used to reject
        // these, and a complete slot would then serve the hard 404 for every
        // in-app navigation after an OTA update.
        let base = temp_base();
        let (m1, bytes1) = test_manifest(vec![
            file_entry("index.html", b"root"),
            file_entry("courses/index.html", b"courses-slotted"),
            file_entry("review.html", b"review-slotted"),
        ]);
        download_to_inactive_slot(&base, &m1, &bytes1, "https://example.com/rel", |f| {
            Ok(match f.path.as_str() {
                "index.html" => b"root".to_vec(),
                "courses/index.html" => b"courses-slotted".to_vec(),
                "review.html" => b"review-slotted".to_vec(),
                _ => b"".to_vec(),
            })
        })
        .unwrap();
        promote_inactive_slot(&base).unwrap();
        assert_eq!(
            lookup_in_active_slot(&base, "courses/"),
            Some(b"courses-slotted".to_vec())
        );
        assert_eq!(
            lookup_in_active_slot(&base, "review/"),
            Some(b"review-slotted".to_vec())
        );
        assert_eq!(lookup_in_active_slot(&base, ""), Some(b"root".to_vec()));
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn active_slot_is_complete_only_once_the_slot_manifest_lands() {
        let base = temp_base();
        // No pointer yet (first run): not complete — bundle fallback applies.
        assert!(!active_slot_is_complete(&base));

        let (m1, bytes1) = test_manifest(vec![file_entry("index.html", b"v1")]);
        download_to_inactive_slot(&base, &m1, &bytes1, "https://example.com/rel", |f| {
            Ok(if f.path == "index.html" {
                b"v1".to_vec()
            } else {
                b"".to_vec()
            })
        })
        .unwrap();
        // Downloaded but not promoted: the ACTIVE slot is still unset.
        assert!(!active_slot_is_complete(&base));

        promote_inactive_slot(&base).unwrap();
        assert!(active_slot_is_complete(&base));
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn boot_counter_increments_and_rolls_back_after_max_misses() {
        let base = temp_base();
        // Boot 1..=MAX_BOOT_MISSES increment the counter, staying on slot A.
        for expected in 1..=MAX_BOOT_MISSES {
            assert_eq!(boot_reconcile(&base).unwrap(), SlotId::A);
            let pointer = read_pointer(&base).unwrap();
            assert_eq!(pointer.missed_confirmations, Some(expected));
        }
        // One more broken boot — the pointer flips BACK to slot B, counter reset.
        assert_eq!(boot_reconcile(&base).unwrap(), SlotId::B);
        let pointer = read_pointer(&base).unwrap();
        assert_eq!(pointer.active, SlotId::B);
        assert_eq!(pointer.missed_confirmations, Some(0));
        // The broken slot becomes the next download target (self-healing).
        assert_eq!(inactive_slot(&base).unwrap(), SlotId::A);
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn pointer_atomicity_survives_a_crash_leftover_tmp_file() {
        let base = temp_base();
        // Committed pointer says B (a previous promotion).
        write_pointer_atomic(
            &base,
            &SlotPointer { active: SlotId::B, updated_at: None, missed_confirmations: Some(0) },
        )
        .unwrap();
        // Simulate a crash mid-write: a stale .tmp full of garbage next to it.
        let tmp = pointer_path(&base).with_extension("json.tmp");
        fs::write(&tmp, b"{ \"active\": \"slot-a\" // torn write").unwrap();

        // Readers only ever consult the committed pointer — never the tmp.
        assert_eq!(read_pointer(&base).unwrap().active, SlotId::B);
        // And the next atomic write replaces BOTH the pointer and the tmp.
        write_pointer_atomic(
            &base,
            &SlotPointer { active: SlotId::A, updated_at: None, missed_confirmations: Some(0) },
        )
        .unwrap();
        assert_eq!(read_pointer(&base).unwrap().active, SlotId::A);
        assert!(!tmp.exists());
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn confirm_boot_ready_resets_the_counter() {
        let base = temp_base();
        boot_reconcile(&base).unwrap();
        assert_eq!(read_pointer(&base).unwrap().missed_confirmations, Some(1));
        confirm_boot_ready(&base).unwrap();
        assert_eq!(read_pointer(&base).unwrap().missed_confirmations, Some(0));
        // Idempotent: confirming again never writes or errors.
        confirm_boot_ready(&base).unwrap();
        assert_eq!(read_pointer(&base).unwrap().missed_confirmations, Some(0));
        // And healthy boots never accumulate toward rollback.
        assert_eq!(boot_reconcile(&base).unwrap(), SlotId::A);
        assert_eq!(read_pointer(&base).unwrap().missed_confirmations, Some(1));
        confirm_boot_ready(&base).unwrap();
        assert_eq!(boot_reconcile(&base).unwrap(), SlotId::A);
        assert_eq!(read_pointer(&base).unwrap().missed_confirmations, Some(1));
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn rollback_returns_the_previously_confirmed_build() {
        let base = temp_base();
        // Real-world shape: slot B was promoted and NEVER confirmed
        // (broken web build); slot A still holds the last good build.
        write_pointer_atomic(
            &base,
            &SlotPointer {
                active: SlotId::B,
                updated_at: None,
                missed_confirmations: Some(MAX_BOOT_MISSES),
            },
        )
        .unwrap();
        assert_eq!(boot_reconcile(&base).unwrap(), SlotId::A);
        let pointer = read_pointer(&base).unwrap();
        assert_eq!(pointer.active, SlotId::A);
        assert_eq!(pointer.missed_confirmations, Some(0));
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn pointer_without_counter_field_still_parses() {
        let base = temp_base();
        // A pointer written by the O1-03-only client (no missedConfirmations).
        fs::write(
            pointer_path(&base),
            r#"{ "active": "slot-b", "updatedAt": "2026-11-23T00:00:00.000Z" }"#,
        )
        .unwrap();
        let pointer = read_pointer(&base).unwrap();
        assert_eq!(pointer.active, SlotId::B);
        assert_eq!(pointer.missed_confirmations, None);
        // And the boot flow upgrades it in place.
        assert_eq!(boot_reconcile(&base).unwrap(), SlotId::B);
        assert_eq!(read_pointer(&base).unwrap().missed_confirmations, Some(1));
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn apply_gate_refuses_during_session_and_allows_after() {
        assert!(can_apply_update(false).is_ok());
        assert!(matches!(can_apply_update(true), Err(UpdateError::Refused(_))));
    }

    #[test]
    fn gated_promotion_leaves_pointer_untouched_during_session() {
        let base = temp_base();
        // Active A (default); a gated promote mid-session is refused, pointer A.
        assert!(matches!(
            promote_inactive_slot_if_allowed(&base, true),
            Err(UpdateError::Refused(_))
        ));
        assert_eq!(active_slot(&base).unwrap(), SlotId::A);
        // Once the session has ended, the same call promotes slot B.
        assert_eq!(promote_inactive_slot_if_allowed(&base, false).unwrap(), SlotId::B);
        assert_eq!(active_slot(&base).unwrap(), SlotId::B);
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn tampered_pointer_is_rejected_at_parse() {
        let base = temp_base();
        // A corrupted pointer (torn write, bit rot, hostile edit) is a hard
        // parse error — the boot flow refuses to guess and the protocol
        // falls back to the bundled payload (lookup_in_active_slot → None).
        for evil in [
            "not json at all",
            "{ \"active\": \"slot-c\" }", // unknown slot id
            "{ \"active\": 42 }",         // wrong type
            "",                           // empty file
        ] {
            fs::write(pointer_path(&base), evil).unwrap();
            assert!(
                matches!(read_pointer(&base), Err(UpdateError::Parse(_))),
                "pointer {evil:?} must be rejected"
            );
        }
        // A VALID but unsigned pointer (written by the native layer itself)
        // still parses — pointers are origin-trusted, signature-trust lives
        // in the manifest (see docs/updates.md integrity section).
        fs::write(
            pointer_path(&base),
            r#"{ "active": "slot-a", "missedConfirmations": 1 }"#,
        )
        .unwrap();
        assert_eq!(read_pointer(&base).unwrap().active, SlotId::A);
        fs::remove_dir_all(&base).ok();
    }

    // ─── Slot ownership: a payload never outlives the app version that staged it ──

    fn owner(shell: &str, bundle: Option<&str>, fingerprint: Option<&str>) -> SlotOwner {
        SlotOwner {
            shell_version: shell.to_string(),
            bundle_version: bundle.map(str::to_string),
            bundle_fingerprint: fingerprint.map(str::to_string),
        }
    }

    /// Fills the inactive slot with a one-file payload and promotes it — the
    /// state a device is in right after it applied a hot update.
    fn staged_payload(base: &Path, stamp: Option<&SlotOwner>) {
        let (manifest, bytes) = test_manifest(vec![file_entry("index.html", b"slotted")]);
        download_to_inactive_slot(base, &manifest, &bytes, "https://example.com/rel", |_| {
            Ok(b"slotted".to_vec())
        })
        .expect("stage payload");
        match stamp {
            Some(owner) => promote_inactive_slot_owned(base, owner).expect("stamp + promote"),
            None => promote_inactive_slot(base).expect("promote"),
        };
    }

    #[test]
    fn owner_matches_only_when_shell_and_bundle_agree() {
        let me = owner("0.1.261205", Some("0.1.261205"), Some("aa"));
        assert!(slot_owner_matches(&me, &me.clone()));
        // A new shell build (APK/installer update).
        assert!(!slot_owner_matches(
            &me,
            &owner("0.1.261210", Some("0.1.261205"), Some("aa"))
        ));
        // Same shell, different bundled export.
        assert!(!slot_owner_matches(
            &me,
            &owner("0.1.261205", Some("0.1.261210"), Some("aa"))
        ));
        // Same version.json, different entry point.
        assert!(!slot_owner_matches(
            &me,
            &owner("0.1.261205", Some("0.1.261205"), Some("bb"))
        ));
        // A build with no version.json still compares by fingerprint.
        let unstamped = owner("0.1.0", None, Some("aa"));
        assert!(slot_owner_matches(&unstamped, &owner("0.1.0", None, Some("aa"))));
        assert!(!slot_owner_matches(&unstamped, &owner("0.1.0", Some("x"), Some("aa"))));
    }

    #[test]
    fn an_empty_updates_dir_is_not_an_error() {
        let base = temp_base();
        assert_eq!(
            reconcile_slot_owner(&base, &owner("0.1.261205", Some("a"), Some("b"))).unwrap(),
            SlotReconcile::NoPayload
        );
        // A stamp with no payload behind it is meaningless — dropped.
        write_slot_owner(&base, &owner("0.1.1", Some("a"), Some("b"))).unwrap();
        assert_eq!(
            reconcile_slot_owner(&base, &owner("0.1.261205", Some("a"), Some("b"))).unwrap(),
            SlotReconcile::NoPayload
        );
        assert!(!slot_owner_path(&base).exists());
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn a_stamped_payload_survives_the_same_app_version() {
        let base = temp_base();
        let me = owner("0.1.261205", Some("0.1.261205"), Some("aa"));
        staged_payload(&base, Some(&me));
        // Two ordinary boots of the build that staged it: kept and served.
        for _ in 0..2 {
            assert_eq!(reconcile_slot_owner(&base, &me).unwrap(), SlotReconcile::Kept);
            boot_reconcile(&base).unwrap();
            confirm_boot_ready(&base).unwrap();
        }
        assert!(active_slot_is_complete(&base));
        assert_eq!(
            lookup_in_active_slot(&base, "index.html"),
            Some(b"slotted".to_vec())
        );
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn a_payload_staged_by_another_app_version_is_discarded() {
        let base = temp_base();
        // A hot update applied by the November build…
        let november = owner("0.1.261125", Some("0.1.261125"), Some("nov"));
        staged_payload(&base, Some(&november));
        assert!(active_slot_is_complete(&base));

        // …then the user installs today's APK over it: same app data, new shell.
        let today = owner("0.1.261205", Some("0.1.261205"), Some("dec"));
        match reconcile_slot_owner(&base, &today).unwrap() {
            SlotReconcile::Discarded(reason) => {
                assert!(reason.contains("0.1.261125"), "reason names the old build: {reason}");
            }
            other => panic!("expected Discarded, got {other:?}"),
        }

        // Nothing of the old payload survives, so the new APK's bundled export
        // is what the webview serves on this boot.
        assert!(!slots_root(&base).exists());
        assert!(!pointer_path(&base).exists());
        assert!(!slot_owner_path(&base).exists());
        assert!(!active_slot_is_complete(&base));
        assert_eq!(lookup_in_active_slot(&base, "index.html"), None);
        assert_eq!(list_current(&base).unwrap().active_version, None);

        // And the app boots cleanly from the bundle afterwards.
        assert_eq!(boot_reconcile(&base).unwrap(), SlotId::A);
        confirm_boot_ready(&base).unwrap();
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn an_unstamped_payload_is_discarded() {
        // The state every device that already has a hot update is in when it
        // installs the build that ships this check: the payload predates the
        // stamp, so it cannot be proven to belong to the running version — and
        // by construction it was staged by an older shell. It is dropped, which
        // is what makes an install-over heal itself without an uninstall.
        let base = temp_base();
        staged_payload(&base, None);
        assert!(active_slot_is_complete(&base));
        match reconcile_slot_owner(&base, &owner("0.1.261205", Some("a"), Some("b"))).unwrap() {
            SlotReconcile::Discarded(reason) => assert!(reason.contains("no owner stamp")),
            other => panic!("expected Discarded, got {other:?}"),
        }
        assert!(!active_slot_is_complete(&base));
        assert_eq!(lookup_in_active_slot(&base, "index.html"), None);
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn a_half_downloaded_slot_is_discarded() {
        // Mid-download when the APK was replaced: files but no slot manifest,
        // and no stamp (the download never reached a promote).
        let base = temp_base();
        let dir = slot_dir(&base, SlotId::B);
        fs::create_dir_all(dir.join("_next/static")).unwrap();
        fs::write(dir.join("index.html"), b"partial").unwrap();
        assert!(!active_slot_is_complete(&base));
        assert!(matches!(
            reconcile_slot_owner(&base, &owner("0.1.261205", Some("a"), Some("b"))).unwrap(),
            SlotReconcile::Discarded(_)
        ));
        assert!(!slots_root(&base).exists());
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn discarding_never_touches_downloaded_installers() {
        // A downloaded APK the user may still be installing is left on disk:
        // the discard only owns `slots/`, the pointer and the stamp.
        let base = temp_base();
        staged_payload(&base, None);
        let apk = base.join("android-update-arm64-v8a.apk");
        fs::write(&apk, b"apk-bytes").unwrap();
        reconcile_slot_owner(&base, &owner("0.1.261205", Some("a"), Some("b"))).unwrap();
        assert!(apk.exists());
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn a_fresh_update_after_a_discard_is_stamped_and_kept() {
        // Self-heal: once the new build runs, its own OTA path stages and stamps
        // a payload that survives the following boots.
        let base = temp_base();
        staged_payload(&base, Some(&owner("0.1.261125", Some("n"), Some("n"))));
        let today = owner("0.1.261205", Some("0.1.261205"), Some("dec"));
        reconcile_slot_owner(&base, &today).unwrap();

        staged_payload(&base, Some(&today));
        assert_eq!(reconcile_slot_owner(&base, &today).unwrap(), SlotReconcile::Kept);
        assert_eq!(
            lookup_in_active_slot(&base, "index.html"),
            Some(b"slotted".to_vec())
        );
        fs::remove_dir_all(&base).ok();
    }
}

// ─── Resumable download tests (O1-16) ────────────────────────────────────────

#[cfg(test)]
mod download_tests {
    use super::*;

    fn temp_file(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "lh-update-o1-16-{}-{}",
            std::process::id(),
            name
        ));
        fs::create_dir_all(&dir).expect("create temp dir");
        dir.join(name)
    }

    /// In-memory fetcher: serves `content[start..]` as 206, or the whole
    /// content as 200 when `ignore_range` is set. `calls` records the offset
    /// each response actually carried — a range-honoring server serves from
    /// the requested `start`, one that strips `Range:` restarts at 0 and
    /// answers with the whole file.
    struct FakeFetcher {
        content: Vec<u8>,
        ignore_range: bool,
        calls: Vec<u64>,
    }

    impl FakeFetcher {
        fn new(content: &[u8]) -> Self {
            Self { content: content.to_vec(), ignore_range: false, calls: vec![] }
        }
    }

    impl RangeFetcher for FakeFetcher {
        fn fetch_range(&mut self, start: u64) -> Result<RangeResponse, UpdateError> {
            if self.ignore_range {
                // A 200 answer carries the file FROM 0 regardless of the
                // requested offset — record what was actually served.
                self.calls.push(0);
                return Ok(RangeResponse::Full(self.content.clone()));
            }
            self.calls.push(start);
            Ok(RangeResponse::Partial(self.content[start as usize..].to_vec()))
        }
    }

    #[test]
    fn range_header_is_open_ended() {
        assert_eq!(range_header(0), "bytes=0-");
        assert_eq!(range_header(1024), "bytes=1024-");
    }

    #[test]
    fn resume_offset_is_file_size_or_zero() {
        let dest = temp_file("offset");
        assert_eq!(resume_offset(&dest), 0);
        fs::write(&dest, b"0123456789").unwrap();
        assert_eq!(resume_offset(&dest), 10);
        fs::remove_dir_all(dest.parent().unwrap()).ok();
    }

    #[test]
    fn progress_percent_saturates() {
        assert_eq!(progress_percent(0, 100), 0);
        assert_eq!(progress_percent(50, 100), 50);
        assert_eq!(progress_percent(100, 100), 100);
        assert_eq!(progress_percent(150, 100), 100);
        assert_eq!(progress_percent(5, 0), 100);
    }

    #[test]
    fn resumes_a_partial_download_and_verifies_the_hash() {
        let dest = temp_file("resume");
        let content: Vec<u8> = (0..100u8).collect();
        let sha = hash_hex(&content);
        // Pre-existing partial: first 40 bytes already on disk.
        fs::write(&dest, &content[..40]).unwrap();

        let mut fetcher = FakeFetcher::new(&content);
        let mut progress = Vec::new();
        download_resumable(&dest, 100, &sha, |d, t| progress.push((d, t)), &mut fetcher)
            .expect("resumed download succeeds");

        // Fetcher was asked to continue at the resume offset, once.
        assert_eq!(fetcher.calls, vec![40]);
        assert_eq!(fs::read(&dest).unwrap(), content);
        // Progress walks 40 → 100.
        assert_eq!(progress, vec![(40, 100), (100, 100)]);
        fs::remove_dir_all(dest.parent().unwrap()).ok();
    }

    #[test]
    fn full_response_restarts_from_scratch() {
        let dest = temp_file("restart");
        let content = b"the-real-content".to_vec();
        // Stale partial with unrelated bytes.
        fs::write(&dest, b"stale").unwrap();

        let mut fetcher = FakeFetcher { content: content.clone(), ignore_range: true, calls: vec![] };
        download_resumable(
            &dest,
            content.len() as u64,
            &hash_hex(&content),
            |_, _| {},
            &mut fetcher,
        )
        .expect("restart download succeeds");

        // Server ignored Range → fetched from 0, final file is the full body.
        assert_eq!(fetcher.calls, vec![0]);
        assert_eq!(fs::read(&dest).unwrap(), content);
        fs::remove_dir_all(dest.parent().unwrap()).ok();
    }

    #[test]
    fn stale_partial_larger_than_total_restarts_at_zero() {
        let dest = temp_file("stale");
        let content = b"tiny".to_vec();
        fs::write(&dest, b"much-longer-than-total").unwrap();

        let mut fetcher = FakeFetcher::new(&content);
        download_resumable(
            &dest,
            content.len() as u64,
            &hash_hex(&content),
            |_, _| {},
            &mut fetcher,
        )
        .expect("stale partial is scratched and restarted");
        assert_eq!(fetcher.calls, vec![0]);
        assert_eq!(fs::read(&dest).unwrap(), content);
        fs::remove_dir_all(dest.parent().unwrap()).ok();
    }

    #[test]
    fn size_mismatch_from_server_is_a_hash_error() {
        let dest = temp_file("sizemismatch");
        let content = b"12345678".to_vec();
        fs::write(&dest, b"1234").unwrap(); // resume offset 4

        struct ShortFetcher;
        impl RangeFetcher for ShortFetcher {
            fn fetch_range(&mut self, _start: u64) -> Result<RangeResponse, UpdateError> {
                Ok(RangeResponse::Partial(b"567".to_vec())) // 3 bytes → 7 total ≠ 8
            }
        }
        assert!(matches!(
            download_resumable(&dest, 8, &hash_hex(&content), |_, _| {}, &mut ShortFetcher),
            Err(UpdateError::Hash(_))
        ));
        fs::remove_dir_all(dest.parent().unwrap()).ok();
    }

    #[test]
    fn final_hash_mismatch_is_rejected() {
        let dest = temp_file("badhash");
        struct WrongFetcher;
        impl RangeFetcher for WrongFetcher {
            fn fetch_range(&mut self, _start: u64) -> Result<RangeResponse, UpdateError> {
                Ok(RangeResponse::Full(b"not-what-the-manifest-said".to_vec()))
            }
        }
        assert!(matches!(
            download_resumable(&dest, 26, &hash_hex(b"expected"), |_, _| {}, &mut WrongFetcher),
            Err(UpdateError::Hash(_))
        ));
        fs::remove_dir_all(dest.parent().unwrap()).ok();
    }

    #[test]
    fn verify_path_hash_verifies_or_rejects() {
        let dest = temp_file("pathhash");
        let content = b"hello stream sha256 verification";
        fs::write(&dest, content).unwrap();
        let expected = hash_hex(content);
        assert!(verify_path_hash(&dest, &expected).is_ok());
        assert!(matches!(
            verify_path_hash(&dest, &"0".repeat(64)),
            Err(UpdateError::Hash(_))
        ));
        assert!(matches!(
            verify_path_hash(&dest, "invalid"),
            Err(UpdateError::InvalidInput(_))
        ));
        fs::remove_dir_all(dest.parent().unwrap()).ok();
    }
}

// ─── Hot-patch chain tests (O1-19) ───────────────────────────────────────────

#[cfg(test)]
mod patch_tests {
    use super::*;
    use std::collections::BTreeMap;

    fn temp_base() -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "lh-update-o1-19-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        fs::create_dir_all(&dir).expect("create temp base dir");
        dir
    }

    /// Builds a zip bundle exactly like `scripts/update-manifest.mjs` emits:
    /// changed files at their export-relative paths (fflate-compatible zip).
    fn zip_bundle(files: &[(&str, &[u8])]) -> Vec<u8> {
        let mut writer = zip::ZipWriter::new(std::io::Cursor::new(Vec::new()));
        for (name, content) in files {
            writer
                .start_file(*name, zip::write::SimpleFileOptions::default())
                .expect("zip start_file");
            std::io::Write::write_all(&mut writer, content).expect("zip write");
        }
        writer.finish().expect("zip finish").into_inner()
    }

    fn manifest_for(version: &str, files: Vec<(&str, &[u8])>) -> (UpdateManifest, Vec<u8>) {
        let manifest = UpdateManifest {
            manifest_version: 1,
            channel: UpdateChannel::Nightly,
            version: version.to_string(),
            build_sha: "chain00".to_string(),
            created_at: "2026-11-23T12:00:00.000Z".to_string(),
            min_native_version: "0.1.0".to_string(),
            requires_native: false,
            files: files
                .into_iter()
                .map(|(path, content)| UpdateFile {
                    path: path.to_string(),
                    sha256: hash_hex(content),
                    size: content.len() as u64,
                })
                .collect(),
            patches: vec![],
            full_package_url: "https://example.com/releases/app.zip".to_string(),
            // Hot-update chain fixtures are web-only: no installer/APK payload.
            full_package_size: None,
            android_packages: None,
        };
        let bytes = serde_json::to_vec(&manifest).expect("serialize manifest");
        (manifest, bytes)
    }

    /// path → sha256 of every file under `dir` (recursive).
    fn hash_slot(dir: &Path) -> BTreeMap<String, String> {
        fn walk(dir: &Path, prefix: &str, map: &mut BTreeMap<String, String>) {
            for entry in fs::read_dir(dir).expect("read_dir") {
                let entry = entry.expect("dir entry");
                let path = entry.path();
                let rel = format!(
                    "{}{}",
                    prefix,
                    entry.file_name().to_string_lossy()
                );
                if path.is_dir() {
                    walk(&path, &format!("{rel}/"), map);
                } else {
                    map.insert(rel, hash_hex(&fs::read(&path).expect("read file")));
                }
            }
        }
        let mut map = BTreeMap::new();
        walk(dir, "", &mut map);
        map
    }

    /// The O1-19 acceptance: apply patches from each of the last 5 manifests.
    #[test]
    fn upgrade_chain_applies_patches_across_five_manifests() {
        let base = temp_base();

        // v1 — the starting build, installed fully via download_to_inactive_slot.
        let (m1, bytes1) = manifest_for(
            "20261121-chain01",
            vec![("a.txt", b"A1"), ("b.txt", b"B1")],
        );
        download_to_inactive_slot(&base, &m1, &bytes1, "https://example.com/rel", |f| {
            Ok(match f.path.as_str() {
                "a.txt" => b"A1".to_vec(),
                _ => b"B1".to_vec(),
            })
        })
        .expect("v1 download");
        promote_inactive_slot(&base).expect("v1 promote");

        // (version, target files, patch contents) — the CI emits patches with
        // ONLY added/changed files (O1-07); deletions ride on the slot clear.
        let steps: [(&str, Vec<(&str, &[u8])>, Vec<(&str, &[u8])>); 4] = [
            (
                "20261122-chain02",
                vec![("a.txt", b"A2"), ("b.txt", b"B1")],
                vec![("a.txt", b"A2")],
            ),
            (
                "20261123-chain03",
                vec![("a.txt", b"A2"), ("b.txt", b"B2"), ("c.txt", b"C1")],
                vec![("b.txt", b"B2"), ("c.txt", b"C1")],
            ),
            // v4 modifies a.txt and DELETES b.txt — the clear handles deletions.
            (
                "20261124-chain04",
                vec![("a.txt", b"A3"), ("c.txt", b"C1")],
                vec![("a.txt", b"A3")],
            ),
            (
                "20261125-chain05",
                vec![("a.txt", b"A3"), ("c.txt", b"C3"), ("d.txt", b"D1")],
                vec![("c.txt", b"C3"), ("d.txt", b"D1")],
            ),
        ];

        let mut installed = m1;
        for (i, (version, files, patch_files)) in steps.iter().enumerate() {
            let (target, target_bytes) = manifest_for(version, files.clone());
            let patch = zip_bundle(patch_files);

            // (v5 is the fifth manifest counting v1 — the "last 5" window.)
            let slot = apply_patch_bundle(&base, &installed, &target, &target_bytes, &patch)
                .unwrap_or_else(|e| panic!("apply step {} failed: {e}", i + 2));
            // Slots alternate A/B/A/B: the v1 PROMOTE made B active, so the
            // first patch fills the INACTIVE slot A, and each step promote
            // swaps the roles for the next one.
            assert_eq!(slot, if i % 2 == 0 { SlotId::A } else { SlotId::B });

            // The filled slot matches the target manifest EXACTLY (additions,
            // modifications and deletions all reconciled). The slot ALSO
            // stores the signed manifest verbatim (O1-19) — its sha is part
            // of the reconciliation, not a stray file.
            let mut expected: BTreeMap<String, String> = target
                .files
                .iter()
                .map(|f| (f.path.clone(), f.sha256.clone()))
                .collect();
            expected.insert("manifest.json".to_string(), hash_hex(&target_bytes));
            assert_eq!(hash_slot(&slot_dir(&base, slot)), expected, "step {}", i + 2);

            promote_inactive_slot(&base).expect("step promote");
            installed = target;
        }

        let status = list_current(&base).unwrap();
        assert_eq!(status.active_version.as_deref(), Some("20261125-chain05"));
        fs::remove_dir_all(&base).ok();
    }

    /// Deletion-only release (CI now emits a ZERO-FILE patch bundle via
    /// update-manifest.mjs' allowEmpty opt-in): the slot clear plus the target
    /// manifest perform the deletion; every remaining file is reused unchanged
    /// from the active slot. The empty archive must be accepted.
    #[test]
    fn deletion_only_patch_with_empty_zip_applies() {
        let base = temp_base();
        let (m1, bytes1) = manifest_for(
            "20261121-del01",
            vec![("a.txt", b"A1"), ("gone.txt", b"GONE")],
        );
        download_to_inactive_slot(&base, &m1, &bytes1, "https://example.com/rel", |f| {
            Ok(match f.path.as_str() {
                "a.txt" => b"A1".to_vec(),
                _ => b"GONE".to_vec(),
            })
        })
        .expect("v1 download");
        promote_inactive_slot(&base).expect("v1 promote");

        // v2 deletes gone.txt; a.txt is byte-identical — an EMPTY patch zip.
        let (m2, bytes2) = manifest_for("20261122-del02", vec![("a.txt", b"A1")]);
        let empty_patch = zip_bundle(&[]);
        apply_patch_bundle(&base, &m1, &m2, &bytes2, &empty_patch).expect("empty patch applies");
        promote_inactive_slot(&base).expect("v2 promote");

        assert_eq!(
            lookup_in_active_slot(&base, "a.txt"),
            Some(b"A1".to_vec())
        );
        assert_eq!(lookup_in_active_slot(&base, "gone.txt"), None);
        let status = list_current(&base).expect("status");
        assert_eq!(status.active_version.as_deref(), Some("20261122-del02"));
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn patch_with_file_missing_from_target_manifest_is_rejected() {
        let base = temp_base();
        let (m1, bytes1) = manifest_for("20261121-chain01", vec![("a.txt", b"A1")]);
        download_to_inactive_slot(&base, &m1, &bytes1, "https://example.com/rel", |_| {
            Ok(b"A1".to_vec())
        })
        .unwrap();
        promote_inactive_slot(&base).unwrap();

        // Target only lists a.txt; the patch smuggles an extra file.
        let (target, target_bytes) = manifest_for("20261122-chain02", vec![("a.txt", b"A2")]);
        let patch = zip_bundle(&[("a.txt", b"A2"), ("evil.txt", b"payload")]);
        assert!(matches!(
            apply_patch_bundle(&base, &m1, &target, &target_bytes, &patch),
            Err(UpdateError::Parse(_))
        ));
        // Pointer untouched (still B — the v1 promote above flipped it), and
        // the slot the patch WOULD have filled (the inactive slot A) holds
        // no smuggled file.
        assert_eq!(active_slot(&base).unwrap(), SlotId::B);
        assert!(!slot_dir(&base, SlotId::A).join("evil.txt").exists());
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn patch_missing_a_changed_file_is_rejected() {
        let base = temp_base();
        let (m1, bytes1) = manifest_for("20261121-chain01", vec![("a.txt", b"A1")]);
        download_to_inactive_slot(&base, &m1, &bytes1, "https://example.com/rel", |_| {
            Ok(b"A1".to_vec())
        })
        .unwrap();
        promote_inactive_slot(&base).unwrap();

        // Target changes a.txt AND adds b.txt, but the patch only has b.txt —
        // a.txt has no source (changed ⇒ not copied, absent ⇒ not patched).
        let (target, target_bytes) = manifest_for(
            "20261122-chain02",
            vec![("a.txt", b"A2"), ("b.txt", b"B1")],
        );
        let patch = zip_bundle(&[("b.txt", b"B1")]);
        assert!(matches!(
            apply_patch_bundle(&base, &m1, &target, &target_bytes, &patch),
            Err(UpdateError::Parse(_))
        ));
        fs::remove_dir_all(&base).ok();
    }

    /// OTA safety: an update, a confirmed boot and a rollback all happen inside the
    /// updates directory. The user's database sits beside it (OPFS in the webview, the
    /// file next to it here), and no step may read, write or remove it.
    #[test]
    fn update_and_rollback_leave_user_data_outside_the_slots_root_untouched() {
        // Own root, so the sibling check below cannot see other tests' temp dirs.
        let root = std::env::temp_dir().join(format!(
            "lh-ota-safety-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let base = root.join("updates");
        fs::create_dir_all(&base).expect("create updates dir");
        let db = root.join("learning-hub.db");
        fs::write(&db, b"user-rows").expect("seed user data");
        let updates_name = base
            .file_name()
            .expect("base name")
            .to_string_lossy()
            .to_string();

        // Ship a v2, promote it, confirm the boot, then ship a broken v3 that never
        // confirms so the boot counter rolls the app back.
        let (v2, v2_bytes) = manifest_for("20261121-chain01", vec![("index.html", b"v2")]);
        download_to_inactive_slot(&base, &v2, &v2_bytes, "https://example.com/rel", |_| {
            Ok(b"v2".to_vec())
        })
        .unwrap();
        promote_inactive_slot(&base).unwrap();
        boot_reconcile(&base).unwrap();
        confirm_boot_ready(&base).unwrap();

        let (v3, v3_bytes) = manifest_for("20261122-chain02", vec![("index.html", b"v3")]);
        download_to_inactive_slot(&base, &v3, &v3_bytes, "https://example.com/rel", |_| {
            Ok(b"v3".to_vec())
        })
        .unwrap();
        promote_inactive_slot(&base).unwrap();
        for _ in 0..=MAX_BOOT_MISSES {
            boot_reconcile(&base).unwrap();
        }

        assert_eq!(
            fs::read(&db).expect("user data still readable"),
            b"user-rows".to_vec()
        );

        // Nothing outside the updates directory appeared beside the database.
        let mut siblings: Vec<String> = fs::read_dir(&root)
            .expect("read root")
            .filter_map(|e| e.ok())
            .map(|e| e.file_name().to_string_lossy().to_string())
            .filter(|n| n != &updates_name)
            .collect();
        siblings.sort();
        assert_eq!(siblings, vec!["learning-hub.db".to_string()]);

        fs::remove_dir_all(&root).ok();
    }

    /// The rollback target keeps serving the last confirmed build, so a rollback is a
    /// pointer flip and never a re-download or a reinstall.
    #[test]
    fn rollback_keeps_serving_the_confirmed_build_without_rewriting_slots() {
        let base = temp_base();
        let (v2, v2_bytes) = manifest_for("20261121-chain01", vec![("index.html", b"v2")]);
        download_to_inactive_slot(&base, &v2, &v2_bytes, "https://example.com/rel", |_| {
            Ok(b"v2".to_vec())
        })
        .unwrap();
        promote_inactive_slot(&base).unwrap();
        boot_reconcile(&base).unwrap();
        confirm_boot_ready(&base).unwrap();
        let good = active_slot(&base).unwrap();

        let (v3, v3_bytes) = manifest_for("20261122-chain02", vec![("index.html", b"v3")]);
        download_to_inactive_slot(&base, &v3, &v3_bytes, "https://example.com/rel", |_| {
            Ok(b"v3".to_vec())
        })
        .unwrap();
        promote_inactive_slot(&base).unwrap();
        for _ in 0..=MAX_BOOT_MISSES {
            boot_reconcile(&base).unwrap();
        }

        assert_eq!(active_slot(&base).unwrap(), good);
        assert_eq!(
            lookup_in_active_slot(&base, "index.html"),
            Some(b"v2".to_vec())
        );
        fs::remove_dir_all(&base).ok();
    }
}

#[cfg(test)]
mod path_confinement_tests {
    use super::*;

    fn base() -> PathBuf {
        std::env::temp_dir().join("lh-confine-test").join("updates")
    }

    #[test]
    fn path_within_rejects_parent_dir_escape() {
        let b = base();
        assert!(path_within(&b, &b.join("slots").join("a.bin")));
        assert!(!path_within(&b, &b.join("..").join("x")));
        assert!(!path_within(&b, &b.join("slots").join("..").join("..").join("x")));
        assert!(!path_within(&b, &b.parent().unwrap().join("other").join("a.bin")));
        assert!(!path_within(&b, Path::new("updates/a.bin")));
    }

    #[test]
    fn apk_path_must_be_the_downloaded_file() {
        let b = base();
        let good = b.join("android-update-0123456789ab.apk");
        assert!(is_update_apk_path(&b, &good));
        assert!(!is_update_apk_path(&b, &std::env::temp_dir().join("evil.apk")));
        assert!(!is_update_apk_path(&b, &b.join("evil.apk")));
        assert!(!is_update_apk_path(
            &b,
            &b.join("..").join("android-update-0123456789ab.apk")
        ));
        assert!(!is_update_apk_path(
            &b,
            &b.join("sub").join("android-update-0123456789ab.apk")
        ));
    }
}

#[cfg(test)]
mod verified_registry_tests {
    use super::*;

    fn manifest(version: &str, apk_sha: Option<&str>) -> UpdateManifest {
        let android = apk_sha.map(|sha| {
            format!(
                r#","androidPackages":{{"android-arm64":{{"url":"https://example.com/a.apk","sha256":"{sha}","size":10}}}}"#
            )
        });
        let json = format!(
            r#"{{"manifestVersion":1,"channel":"nightly","version":"{version}","buildSha":"abc1234","createdAt":"2026-11-22T10:00:00.000Z","minNativeVersion":"0.1.0","requiresNative":false,"files":[],"patches":[],"fullPackageUrl":"https://example.com/app.zip"{}}}"#,
            android.unwrap_or_default()
        );
        parse_manifest(&json).unwrap()
    }

    #[test]
    fn only_remembered_manifests_are_verified() {
        let mut reg = VerifiedRegistry::default();
        let good = manifest("nightly-1", None);
        assert!(!reg.manifest_is_verified(&good));
        reg.remember(&good);
        assert!(reg.manifest_is_verified(&good));
        // A webview-supplied manifest that differs in any field is rejected.
        assert!(!reg.manifest_is_verified(&manifest("nightly-2", None)));
    }

    #[test]
    fn apk_hashes_come_only_from_verified_manifests() {
        let sha = "ab".repeat(32);
        let mut reg = VerifiedRegistry::default();
        assert!(!reg.apk_is_verified(&sha, 10));
        reg.remember(&manifest("nightly-1", Some(&sha)));
        assert!(reg.apk_is_verified(&sha, 10));
        assert!(reg.apk_is_verified(&sha.to_uppercase(), 10));
        assert!(!reg.apk_is_verified(&"cd".repeat(32), 10));
        // The size must match too: a huge webview-supplied total cannot fill the disk.
        assert!(!reg.apk_is_verified(&sha, u64::MAX));
    }

    #[test]
    fn registry_is_bounded() {
        let mut reg = VerifiedRegistry::default();
        for i in 0..20 {
            reg.remember(&manifest(&format!("nightly-{i}"), None));
        }
        assert!(reg.manifests.len() <= VerifiedRegistry::MAX_ENTRIES);
        assert!(!reg.manifest_is_verified(&manifest("nightly-0", None)));
        assert!(reg.manifest_is_verified(&manifest("nightly-19", None)));
    }
}

#[cfg(test)]
mod ota_gate_tests {
    use super::*;

    #[test]
    fn generic_downloader_cannot_use_the_apk_name_prefix() {
        let b = std::env::temp_dir().join("lh-gate").join("updates");
        assert!(is_reserved_download_name(&b.join("android-update-0123456789ab.apk")));
        assert!(is_reserved_download_name(&b.join("android-update-x")));
        assert!(!is_reserved_download_name(&b.join("patch-0123456789ab.zip")));
        assert!(is_reserved_download_name(Path::new("/")));
    }

    #[test]
    fn only_listed_patches_are_accepted() {
        let json = r#"{"manifestVersion":1,"channel":"nightly","version":"n2","buildSha":"abc1234","createdAt":"2026-11-22T10:00:00.000Z","minNativeVersion":"0.1.0","requiresNative":false,"files":[],"patches":[{"fromVersion":"n1","url":"https://example.com/p.zip","sha256":"aa","size":5}],"fullPackageUrl":"https://example.com/app.zip"}"#;
        let m = parse_manifest(json).unwrap();
        assert!(patch_is_listed(&m, "https://example.com/p.zip", "aa", 5));
        assert!(!patch_is_listed(&m, "https://evil.example/p.zip", "aa", 5));
        assert!(!patch_is_listed(&m, "https://example.com/p.zip", "bb", 5));
        assert!(!patch_is_listed(&m, "https://example.com/p.zip", "aa", 6));
    }
}

#[cfg(test)]
mod bounded_read_tests {
    use super::*;

    /// Endless zero stream: reading it unbounded would never return.
    struct Endless;
    impl Read for Endless {
        fn read(&mut self, buf: &mut [u8]) -> std::io::Result<usize> {
            buf.fill(0);
            Ok(buf.len())
        }
    }

    #[test]
    fn read_bounded_stops_one_byte_past_the_limit() {
        let got = read_bounded(&mut Endless, 1000).unwrap();
        assert_eq!(got.len(), 1001);
    }

    #[test]
    fn read_bounded_returns_short_streams_whole() {
        let mut src = std::io::Cursor::new(vec![7u8; 10]);
        assert_eq!(read_bounded(&mut src, 1000).unwrap().len(), 10);
    }
}
