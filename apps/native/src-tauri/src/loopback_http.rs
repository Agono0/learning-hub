//! Small helpers for the Max Focus loopback server (127.0.0.1:47615).
//!
//! Kept free of Tauri so it compiles and tests on its own. It adds, without changing what the
//! server answers to a valid client:
//! - a constant-time token comparison (`ct_eq`) that does not return early on a mismatch or on
//!   a length difference;
//! - a bounded request read (`read_request_head`): a total deadline, a byte cap and read/write
//!   timeouts, so an idle or slow client frees its thread instead of holding it forever;
//! - a connection cap (`ConnGuard`), so a flood of idle connections cannot grow threads
//!   without limit;
//! - a signed lock proof (`build_lock_proof`, LOK-904): when the request asks with `?nonce=`,
//!   the lock reply carries an HMAC-SHA256 proof under the pairing token, byte-identical to
//!   the web fallback's signer (`packages/core/src/focus-lock/fallback-proof.ts`), so the
//!   extension can verify a loopback reply exactly like the web route. Only the crate's
//!   existing `sha2` and `serde_json` dependencies are used.
//!
//! The proof authenticates REPLIES to whoever holds the pairing token. It does not
//! authenticate who owns the port, and it does not change the pairing model.

use std::io::{ErrorKind, Read, Write};
use std::net::TcpStream;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::{Duration, Instant};

/// Most requests this server accepts at once. Extra connections get a 503 and are closed.
pub const MAX_CONNECTIONS: usize = 16;
/// Largest request head (request line plus headers) read before refusing.
pub const MAX_HEAD_BYTES: usize = 8 * 1024;
/// Total time a client has to send a full request head.
pub const READ_DEADLINE: Duration = Duration::from_secs(5);
/// Time allowed to write a response before giving up on a stalled client.
pub const WRITE_TIMEOUT: Duration = Duration::from_secs(5);

/// Write timeout for the inline 503 reply.
pub const BUSY_WRITE_TIMEOUT: Duration = Duration::from_millis(250);

static ACTIVE: AtomicUsize = AtomicUsize::new(0);

/// Holds one of the connection slots until dropped.
pub struct ConnGuard(&'static AtomicUsize);

impl ConnGuard {
    /// Take a slot, or `None` when `MAX_CONNECTIONS` are already in use.
    pub fn acquire() -> Option<ConnGuard> {
        Self::acquire_in(&ACTIVE, MAX_CONNECTIONS)
    }

    fn acquire_in(counter: &'static AtomicUsize, max: usize) -> Option<ConnGuard> {
        let prev = counter.fetch_add(1, Ordering::AcqRel);
        if prev >= max {
            counter.fetch_sub(1, Ordering::AcqRel);
            return None;
        }
        Some(ConnGuard(counter))
    }
}

impl Drop for ConnGuard {
    fn drop(&mut self) {
        self.0.fetch_sub(1, Ordering::AcqRel);
    }
}

/// Equality for secrets with no early exit. Always walks `max(len)` bytes and folds a length
/// difference into the result, so the position of the first mismatch does not change the work.
/// Bounds, stated plainly: the work still grows with the longer input (the presented token is
/// at most one header line of an 8 KiB head), so this does not hide token LENGTH from a
/// caller that can measure that; it removes the easy byte-by-byte early-exit only.
pub fn ct_eq(a: &[u8], b: &[u8]) -> bool {
    let n = a.len().max(b.len());
    let mut diff: usize = a.len() ^ b.len();
    for i in 0..n {
        let x = *a.get(i).unwrap_or(&0);
        let y = *b.get(i).unwrap_or(&0);
        diff |= (x ^ y) as usize;
    }
    // Keep the comparison from being turned back into an early exit by the optimizer.
    std::hint::black_box(diff) == 0
}

#[derive(Debug, PartialEq, Eq)]
pub enum ReadError {
    /// The client did not finish the request head within `READ_DEADLINE`.
    Timeout,
    /// The head was larger than `MAX_HEAD_BYTES`.
    TooLarge,
    /// The client closed before sending a full head, or the read failed.
    Closed,
}

/// Read until the end of the request head (`\r\n\r\n`), never beyond `MAX_HEAD_BYTES`, within
/// `deadline` in total. The body, if any, is not read: no route here uses one.
pub fn read_request_head(stream: &mut TcpStream, deadline: Duration) -> Result<String, ReadError> {
    let _ = stream.set_write_timeout(Some(WRITE_TIMEOUT));
    let start = Instant::now();
    let mut buf: Vec<u8> = Vec::with_capacity(512);
    let mut chunk = [0u8; 1024];
    loop {
        if let Some(end) = find_head_end(&buf) {
            buf.truncate(end);
            return Ok(String::from_utf8_lossy(&buf).into_owned());
        }
        if buf.len() >= MAX_HEAD_BYTES {
            return Err(ReadError::TooLarge);
        }
        let left = deadline.saturating_sub(start.elapsed());
        if left.is_zero() {
            return Err(ReadError::Timeout);
        }
        let _ = stream.set_read_timeout(Some(left));
        match stream.read(&mut chunk) {
            Ok(0) => return Err(ReadError::Closed),
            Ok(n) => buf.extend_from_slice(&chunk[..n]),
            Err(e) if matches!(e.kind(), ErrorKind::WouldBlock | ErrorKind::TimedOut) => {
                return Err(ReadError::Timeout)
            }
            Err(e) if e.kind() == ErrorKind::Interrupted => continue,
            Err(_) => return Err(ReadError::Closed),
        }
    }
}

fn find_head_end(buf: &[u8]) -> Option<usize> {
    buf.windows(4).position(|w| w == b"\r\n\r\n")
}

/// The bearer token of the first `Authorization: Bearer <token>` header (name and scheme are
/// case-insensitive), or "" when absent. Only the head is searched, so a body can never smuggle
/// a header.
pub fn extract_bearer(head: &str) -> &str {
    for line in head.lines().skip(1) {
        let Some((name, value)) = line.split_once(':') else {
            continue;
        };
        if !name.trim().eq_ignore_ascii_case("authorization") {
            continue;
        }
        let value = value.trim();
        if value.len() > 7
            && value.is_char_boundary(7)
            && value[..7].eq_ignore_ascii_case("bearer ")
        {
            return value[7..].trim();
        }
        return "";
    }
    ""
}

/// What a request head asks for, after the token check.
#[derive(Debug, PartialEq, Eq)]
pub enum Route {
    Options,
    Unauthorized,
    Lock,
    Heartbeat,
    NotFound,
    Malformed,
}

/// Classify a request head. An empty expected token never authorizes (no active lock).
pub fn classify(head: &str, expected_token: &str) -> Route {
    let mut parts = head.lines().next().unwrap_or("").split_whitespace();
    let (Some(method), Some(path)) = (parts.next(), parts.next()) else {
        return Route::Malformed;
    };
    if method == "OPTIONS" {
        return Route::Options;
    }
    let presented = extract_bearer(head);
    // Evaluate the comparison first, then the emptiness rule, with no early return between.
    let same = ct_eq(presented.as_bytes(), expected_token.as_bytes());
    if expected_token.is_empty() || !same {
        return Route::Unauthorized;
    }
    // A query string (the proof nonce, LOK-904) never changes the route.
    let path = path.split('?').next().unwrap_or(path);
    match path {
        "/v1/lock" | "/v1/status" => Route::Lock,
        "/v1/heartbeat" => Route::Heartbeat,
        _ => Route::NotFound,
    }
}

/// Reply to a connection that could not get a slot.
///
/// Runs inline in the accept loop (no worker is spawned for a rejected connection, so a flood
/// cannot grow threads). The reply is ~100 bytes and the write timeout is short, so a client
/// that never reads cannot stall accepting for long.
pub fn write_busy(stream: &mut TcpStream) {
    let _ = stream.set_write_timeout(Some(BUSY_WRITE_TIMEOUT));
    let _ = stream.write_all(
        b"HTTP/1.1 503 Service Unavailable\r\nContent-Type: application/json\r\nContent-Length: 16\r\nConnection: close\r\n\r\n{\"error\":\"Busy\"}",
    );
}

// ─── Signed lock proof (LOK-904) ────────────────────────────────────────────
//
// The companion extension asks `GET /v1/lock?nonce=...` and verifies the reply the same way
// it verifies the web fallback (`packages/core/src/focus-lock/fallback-proof.ts`): an
// HMAC-SHA256 over a length-prefixed canonical string, keyed by the pairing token, bound to a
// fresh nonce and a 60 s validity window. Once the extension checks the proof, a process
// squatting on the port without the token can no longer return "inactive" (dropping the
// lock) or a far-future "active" (installing one). The layout, limits and base64url encoding
// below mirror the TS signer byte for byte; the tests pin the TS signer's own vectors.

/// Proof format version, mirrored from `PROOF_VERSION` in fallback-proof.ts.
pub const PROOF_VERSION: u32 = 1;
/// Validity window a proof claims. The TS signer defaults to 60 s and clamps at 120 s; the
/// bridge always issues the default.
pub const PROOF_TTL_MS: i64 = 60_000;
/// Limits mirrored from fallback-proof.ts so a proof issued here is always one the verifier
/// accepts.
pub const MAX_PROOF_DOMAINS: usize = 500;
pub const MAX_DOMAIN_CHARS: usize = 253;

/// The nonce of the first `nonce=` query parameter on the request line, when it is a valid
/// proof nonce. Anything else — no query, no nonce parameter, a malformed one — is `None`,
/// which means "answer without a proof", never an error: extensions that predate the proof
/// never send one.
pub fn proof_nonce(head: &str) -> Option<String> {
    let path = head.lines().next()?.split_whitespace().nth(1)?;
    let (_, query) = path.split_once('?')?;
    for pair in query.split('&') {
        if let Some(value) = pair.strip_prefix("nonce=") {
            return if is_valid_nonce(value) {
                Some(value.to_string())
            } else {
                None
            };
        }
    }
    None
}

/// `^[A-Za-z0-9_-]{16,64}$` — the exact TS rule (`isValidNonce`). Everything the rule admits
/// is ASCII, so byte length and the TS string length agree.
pub fn is_valid_nonce(n: &str) -> bool {
    (16..=64).contains(&n.len())
        && n.bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

/// The lock fields a proof covers. `ends_at` is `None` only for an inactive lock. The bridge
/// has no absolute ceiling to report, so `hardCapAt` is always null: the session layer's 4 h
/// cap is enforced where the session is made, and the verifier enforces its own horizon from
/// its own clock.
#[derive(Debug, Clone)]
pub struct ProofLock {
    pub active: bool,
    pub ends_at: Option<String>,
    pub domains: Vec<String>,
}

/// Lowercase, trim, validate, de-duplicate and sort, mirroring `normalizeProofDomains`.
/// `None` when anything is malformed: a bad list never produces a valid-looking proof.
pub fn normalize_proof_domains(input: &[String]) -> Option<Vec<String>> {
    if input.len() > MAX_PROOF_DOMAINS {
        return None;
    }
    let mut out: Vec<String> = Vec::with_capacity(input.len());
    for d in input {
        let n = d.trim().to_lowercase();
        if n.is_empty() || n.len() > MAX_DOMAIN_CHARS || !is_proof_domain(&n) {
            return None;
        }
        if !out.contains(&n) {
            out.push(n);
        }
    }
    out.sort();
    Some(out)
}

/// Dot-separated labels of `[a-z0-9_-]` that start and end with `[a-z0-9_]`, 1-253 chars
/// overall — the TS `DOMAIN_RE`, so underscores stay legal.
fn is_proof_domain(d: &str) -> bool {
    !d.is_empty()
        && d.len() <= MAX_DOMAIN_CHARS
        && d.split('.').all(|label| {
            !label.is_empty()
                && label.bytes().all(|b| {
                    b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'_' || b == b'-'
                })
                && label.as_bytes()[0] != b'-'
                && !label.ends_with('-')
        })
}

/// Fixed, unambiguous byte layout of everything that influences acceptance. Every field is
/// length-prefixed, so no value can borrow bytes from its neighbour. Byte-identical to
/// `canonicalProofString` in fallback-proof.ts; every character that can appear here (nonce,
/// ISO timestamps, validated domains) is ASCII, so byte length and the TS string length
/// agree.
pub fn canonical_proof_string(
    nonce: &str,
    issued_at: &str,
    expires_at: &str,
    active: bool,
    ends_at: Option<&str>,
    hard_cap_at: Option<&str>,
    domains: &[String],
) -> String {
    fn f(name: &str, value: &str) -> String {
        format!("{name}:{}:{value}\n", value.len())
    }
    let mut s = String::from("lh-focus-lock-proof\n");
    s.push_str(&f("v", "1"));
    s.push_str(&f("nonce", nonce));
    s.push_str(&f("issuedAt", issued_at));
    s.push_str(&f("expiresAt", expires_at));
    s.push_str(&f("active", if active { "1" } else { "0" }));
    s.push_str(&f(
        "endsAt",
        &ends_at.map(|e| format!("={e}")).unwrap_or_else(|| "-".to_string()),
    ));
    s.push_str(&f(
        "hardCapAt",
        &hard_cap_at
            .map(|e| format!("={e}"))
            .unwrap_or_else(|| "-".to_string()),
    ));
    s.push_str(&f("domains", &domains.len().to_string()));
    for d in domains {
        s.push_str(&f("d", d));
    }
    s
}

/// HMAC-SHA256 (RFC 2104) over the sha2 crate the updater already uses, so the proof adds no
/// dependency. Pinned against the RFC 4231 vectors in the tests.
pub fn hmac_sha256(key: &[u8], msg: &[u8]) -> [u8; 32] {
    use sha2::{Digest, Sha256};
    const BLOCK: usize = 64;
    let mut k = [0u8; BLOCK];
    if key.len() > BLOCK {
        k[..32].copy_from_slice(&Sha256::digest(key));
    } else {
        k[..key.len()].copy_from_slice(key);
    }
    let mut ipad = [0x36u8; BLOCK];
    let mut opad = [0x5cu8; BLOCK];
    for i in 0..BLOCK {
        ipad[i] ^= k[i];
        opad[i] ^= k[i];
    }
    let mut inner = Sha256::new();
    inner.update(ipad);
    inner.update(msg);
    let inner = inner.finalize();
    let mut outer = Sha256::new();
    outer.update(opad);
    outer.update(inner);
    let mut out = [0u8; 32];
    out.copy_from_slice(&outer.finalize());
    out
}

/// Base64url without padding (RFC 4648 §5), the TS `b64url`: a 32-byte MAC is 43 chars.
pub fn b64url(bytes: &[u8]) -> String {
    const ALPHABET: &[u8; 64] =
        b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let mut s = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let n = (chunk[0] as u32) << 16
            | (*chunk.get(1).unwrap_or(&0) as u32) << 8
            | (*chunk.get(2).unwrap_or(&0) as u32);
        s.push(ALPHABET[(n >> 18) as usize & 63] as char);
        s.push(ALPHABET[(n >> 12) as usize & 63] as char);
        if chunk.len() > 1 {
            s.push(ALPHABET[(n >> 6) as usize & 63] as char);
        }
        if chunk.len() > 2 {
            s.push(ALPHABET[n as usize & 63] as char);
        }
    }
    s
}

/// `YYYY-MM-DDTHH:MM:SS.mmmZ` for milliseconds since the Unix epoch — the exact shape of the
/// TS `new Date(ms).toISOString()`, always with three fraction digits. No date crate: the
/// days-to-civil conversion is Howard Hinnant's, pinned against known epochs in the tests.
pub fn iso_from_unix_ms(ms: i64) -> String {
    let secs = ms.div_euclid(1_000);
    let millis = ms.rem_euclid(1_000);
    let days = secs.div_euclid(86_400);
    let sod = secs.rem_euclid(86_400);
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64; // [0, 146096]
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365; // [0, 399]
    let year = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100); // [0, 365]
    let mp = (5 * doy + 2) / 153; // [0, 11]
    let day = doy - (153 * mp + 2) / 5 + 1; // [1, 31]
    let month = if mp < 10 { mp + 3 } else { mp - 9 }; // [1, 12]
    let year = if month <= 2 { year + 1 } else { year };
    format!(
        "{year:04}-{month:02}-{day:02}T{:02}:{:02}:{:02}.{millis:03}Z",
        sod / 3_600,
        sod % 3_600 / 60,
        sod % 60,
    )
}

/// The verifier's timestamp shape `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$`. An
/// end time that does not match it would make the whole proof unverifiable, so it is never
/// signed.
fn is_zulu_iso(s: &str) -> bool {
    let (main, frac) = match s.strip_suffix('Z') {
        Some(m) => match m.split_once('.') {
            Some((a, f)) => (a, Some(f)),
            None => (m, None),
        },
        None => return false,
    };
    let b = main.as_bytes();
    if b.len() != 19
        || b[4] != b'-'
        || b[7] != b'-'
        || b[10] != b'T'
        || b[13] != b':'
        || b[16] != b':'
        || ![0usize, 1, 2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 18]
            .iter()
            .all(|&i| b[i].is_ascii_digit())
    {
        return false;
    }
    match frac {
        None => true,
        Some(f) => (1..=3).contains(&f.len()) && f.bytes().all(|c| c.is_ascii_digit()),
    }
}

/// Sign a lock exactly as the web fallback does: normalize the domains, stamp `now_ms` and
/// `now_ms + PROOF_TTL_MS`, MAC the canonical string under the pairing token. `None` — the
/// route answers without a `proof` field — when the token is empty, the nonce or a domain is
/// malformed, or the end time is not a Zulu ISO timestamp. That mirrors the TS signer
/// throwing and the web route omitting the proof, and it never produces a valid-looking bad
/// proof.
pub fn build_lock_proof(
    token: &str,
    nonce: &str,
    lock: &ProofLock,
    now_ms: i64,
) -> Option<serde_json::Value> {
    if token.is_empty() || !is_valid_nonce(nonce) {
        return None;
    }
    let domains = normalize_proof_domains(&lock.domains)?;
    if let Some(e) = &lock.ends_at {
        if !is_zulu_iso(e) {
            return None;
        }
    }
    let issued_at = iso_from_unix_ms(now_ms);
    let expires_at = iso_from_unix_ms(now_ms + PROOF_TTL_MS);
    let canonical = canonical_proof_string(
        nonce,
        &issued_at,
        &expires_at,
        lock.active,
        lock.ends_at.as_deref(),
        None,
        &domains,
    );
    let mac = b64url(&hmac_sha256(token.as_bytes(), canonical.as_bytes()));
    Some(serde_json::json!({
        "v": PROOF_VERSION,
        "nonce": nonce,
        "issuedAt": issued_at,
        "expiresAt": expires_at,
        "lock": {
            "active": lock.active,
            "endsAt": lock.ends_at.as_deref(),
            "hardCapAt": null,
            "domains": domains,
        },
        "mac": mac,
    }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::TcpListener;
    use std::thread;

    #[test]
    fn ct_eq_matches_equal_and_rejects_everything_else() {
        assert!(ct_eq(b"abc", b"abc"));
        assert!(ct_eq(b"", b""));
        assert!(!ct_eq(b"abc", b"abd"));
        assert!(!ct_eq(b"abc", b"ab"));
        assert!(!ct_eq(b"ab", b"abc"));
        // A guess that is a prefix, or that pads with the same byte, is not equal.
        assert!(!ct_eq(b"abc", b"abc\0"));
        assert!(!ct_eq(b"", b"x"));
    }

    #[test]
    fn bearer_parsing_is_case_insensitive_and_head_only() {
        let h = "GET /v1/lock HTTP/1.1\r\nHost: x\r\nAUTHORIZATION: bearer tok123 \r\n";
        assert_eq!(extract_bearer(h), "tok123");
        assert_eq!(extract_bearer("GET / HTTP/1.1\r\nHost: x\r\n"), "");
        assert_eq!(
            extract_bearer("GET / HTTP/1.1\r\nAuthorization: Basic abc\r\n"),
            ""
        );
        // The request line is never read as a header.
        assert_eq!(extract_bearer("Authorization: Bearer x HTTP/1.1\r\n"), "");
        // Multibyte input does not panic on the prefix slice.
        assert_eq!(
            extract_bearer("GET / HTTP/1.1\r\nAuthorization: Bearé x\r\n"),
            ""
        );
    }

    #[test]
    fn routes_require_the_matching_token() {
        let ok = |p: &str| format!("GET {p} HTTP/1.1\r\nAuthorization: Bearer secret\r\n");
        assert_eq!(classify(&ok("/v1/lock"), "secret"), Route::Lock);
        assert_eq!(classify(&ok("/v1/status"), "secret"), Route::Lock);
        assert_eq!(classify(&ok("/nope"), "secret"), Route::NotFound);
        assert_eq!(classify(&ok("/v1/lock"), "other"), Route::Unauthorized);
        assert_eq!(classify(&ok("/v1/lock"), ""), Route::Unauthorized);
        assert_eq!(
            classify("GET /v1/lock HTTP/1.1\r\n", "secret"),
            Route::Unauthorized
        );
        assert_eq!(
            classify("GET /v1/lock HTTP/1.1\r\nAuthorization: Bearer \r\n", ""),
            Route::Unauthorized
        );
        assert_eq!(
            classify("OPTIONS /v1/lock HTTP/1.1\r\n", "secret"),
            Route::Options
        );
        assert_eq!(classify("", "secret"), Route::Malformed);
        let hb = "POST /v1/heartbeat HTTP/1.1\r\nAuthorization: Bearer secret\r\n";
        assert_eq!(classify(hb, "secret"), Route::Heartbeat);
    }

    #[test]
    fn connection_slots_are_capped_and_released() {
        static LOCAL: AtomicUsize = AtomicUsize::new(0);
        let a = ConnGuard::acquire_in(&LOCAL, 2).expect("slot 1");
        let b = ConnGuard::acquire_in(&LOCAL, 2).expect("slot 2");
        assert!(
            ConnGuard::acquire_in(&LOCAL, 2).is_none(),
            "third must be refused"
        );
        assert_eq!(
            LOCAL.load(Ordering::SeqCst),
            2,
            "a refused attempt leaves no slot held"
        );
        drop(a);
        assert!(
            ConnGuard::acquire_in(&LOCAL, 2).is_some(),
            "a dropped guard frees its slot"
        );
        drop(b);
    }

    fn pair() -> (TcpStream, TcpStream) {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = l.local_addr().unwrap();
        let client = TcpStream::connect(addr).unwrap();
        let (server, _) = l.accept().unwrap();
        (client, server)
    }

    #[test]
    fn an_idle_client_times_out_instead_of_holding_the_thread() {
        let (_idle_client, mut server) = pair();
        let t = Instant::now();
        let r = read_request_head(&mut server, Duration::from_millis(300));
        assert_eq!(r, Err(ReadError::Timeout));
        assert!(
            t.elapsed() < Duration::from_secs(2),
            "returned promptly after the deadline"
        );
    }

    #[test]
    fn a_slow_drip_client_hits_the_total_deadline() {
        let (mut client, mut server) = pair();
        let h = thread::spawn(move || {
            for _ in 0..10 {
                if client.write_all(b"A").is_err() {
                    break;
                }
                thread::sleep(Duration::from_millis(100));
            }
        });
        let r = read_request_head(&mut server, Duration::from_millis(300));
        assert_eq!(r, Err(ReadError::Timeout));
        drop(server);
        let _ = h.join();
    }

    #[test]
    fn an_oversized_head_is_refused() {
        let (mut client, mut server) = pair();
        let h = thread::spawn(move || {
            let junk = vec![b'a'; MAX_HEAD_BYTES + 100];
            let _ = client.write_all(&junk);
            client
        });
        let r = read_request_head(&mut server, Duration::from_secs(2));
        assert_eq!(r, Err(ReadError::TooLarge));
        let _ = h.join();
    }

    #[test]
    fn a_closed_client_is_reported() {
        let (client, mut server) = pair();
        drop(client);
        assert_eq!(
            read_request_head(&mut server, Duration::from_secs(1)),
            Err(ReadError::Closed)
        );
    }

    #[test]
    fn a_normal_authorized_heartbeat_over_a_fragmented_request_works() {
        let (mut client, mut server) = pair();
        let h = thread::spawn(move || {
            client
                .write_all(b"POST /v1/heartbeat HTTP/1.1\r\nHost: 127.0.0.1\r\n")
                .unwrap();
            thread::sleep(Duration::from_millis(50));
            client
                .write_all(b"Authorization: Bearer secret\r\nContent-Length: 0\r\n\r\n")
                .unwrap();
            client
        });
        let head = read_request_head(&mut server, Duration::from_secs(2)).expect("head");
        assert_eq!(classify(&head, "secret"), Route::Heartbeat);
        assert_eq!(classify(&head, "wrong"), Route::Unauthorized);
        let _ = h.join();
    }

    fn pair_sc() -> (TcpStream, TcpStream) {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let c = TcpStream::connect(l.local_addr().unwrap()).unwrap();
        let (srv, _) = l.accept().unwrap();
        (srv, c)
    }

    #[test]
    fn the_slot_is_released_after_every_read_failure_kind() {
        static LOCAL: AtomicUsize = AtomicUsize::new(0);
        // Timeout, TooLarge, Closed: each runs on a worker holding a slot, as in the server.
        for kind in 0..3 {
            let (mut srv, mut cli) = pair_sc();
            let guard = ConnGuard::acquire_in(&LOCAL, 4).unwrap();
            assert_eq!(LOCAL.load(Ordering::SeqCst), 1);
            let h = thread::spawn(move || {
                let _guard = guard;
                read_request_head(&mut srv, Duration::from_millis(150))
            });
            match kind {
                0 => {} // idle: stays open, no bytes
                1 => {
                    let _ = cli.write_all(&vec![b'a'; MAX_HEAD_BYTES + 10]);
                }
                _ => drop(
                    cli.try_clone()
                        .map(|c| c.shutdown(std::net::Shutdown::Both)),
                ),
            }
            let r = h.join().unwrap();
            assert!(r.is_err());
            assert_eq!(
                LOCAL.load(Ordering::SeqCst),
                0,
                "slot leaked for kind {kind}"
            );
            drop(cli);
        }
    }

    #[test]
    fn the_slot_is_released_when_the_worker_panics() {
        static LOCAL: AtomicUsize = AtomicUsize::new(0);
        let guard = ConnGuard::acquire_in(&LOCAL, 4).unwrap();
        let h = thread::spawn(move || {
            let _guard = guard;
            panic!("worker failed");
        });
        assert!(h.join().is_err());
        assert_eq!(LOCAL.load(Ordering::SeqCst), 0);
    }

    #[test]
    fn a_burst_over_the_cap_is_rejected_inline_without_extra_workers() {
        static LOCAL: AtomicUsize = AtomicUsize::new(0);
        let mut held = Vec::new();
        let mut rejected = 0;
        let started = Instant::now();
        for _ in 0..64 {
            let (mut srv, _cli) = pair_sc();
            match ConnGuard::acquire_in(&LOCAL, 4) {
                Some(g) => held.push(g),
                None => {
                    write_busy(&mut srv);
                    rejected += 1;
                }
            }
        }
        assert_eq!(held.len(), 4);
        assert_eq!(rejected, 60);
        assert_eq!(LOCAL.load(Ordering::SeqCst), 4, "rejects hold no slot");
        assert!(started.elapsed() < Duration::from_secs(3));
    }

    #[test]
    fn fragmented_head_with_mixed_case_header_is_authorized() {
        let (mut srv, mut cli) = pair_sc();
        let h = thread::spawn(move || read_request_head(&mut srv, Duration::from_secs(2)));
        for part in [
            &b"POST /v1/heartbeat HT"[..],
            b"TP/1.1\r\nAUTHORIZATION: bEaReR tok",
            b"en\r\n\r\n",
        ] {
            cli.write_all(part).unwrap();
            cli.flush().unwrap();
            thread::sleep(Duration::from_millis(30));
        }
        let head = h.join().unwrap().unwrap();
        assert_eq!(classify(&head, "token"), Route::Heartbeat);
        assert_eq!(classify(&head, "tokeN"), Route::Unauthorized);
    }

    // ─── Signed lock proof (LOK-904) ─────────────────────────────────────────

    #[test]
    fn a_query_string_does_not_change_the_route() {
        let ok = |p: &str| format!("GET {p} HTTP/1.1\r\nAuthorization: Bearer secret\r\n");
        assert_eq!(
            classify(&ok("/v1/lock?nonce=AAAAAAAAAAAAAAAAAAAAAA"), "secret"),
            Route::Lock
        );
        assert_eq!(
            classify(&ok("/v1/status?nonce=AAAAAAAAAAAAAAAAAAAAAA"), "secret"),
            Route::Lock
        );
        assert_eq!(
            classify(&ok("/v1/lock?other=1"), "secret"),
            Route::Lock
        );
        let hb = "POST /v1/heartbeat?x=1 HTTP/1.1\r\nAuthorization: Bearer secret\r\n";
        assert_eq!(classify(hb, "secret"), Route::Heartbeat);
    }

    #[test]
    fn proof_nonce_reads_the_first_valid_nonce_parameter() {
        let h = "GET /v1/lock?nonce=AAAAAAAAAAAAAAAAAAAAAA HTTP/1.1\r\nHost: x\r\n";
        assert_eq!(proof_nonce(h), Some("AAAAAAAAAAAAAAAAAAAAAA".to_string()));
        let h = "GET /v1/lock?x=1&nonce=AAAAAAAAAAAAAAAAAAAAAA&y=2 HTTP/1.1\r\n";
        assert_eq!(proof_nonce(h), Some("AAAAAAAAAAAAAAAAAAAAAA".to_string()));
        let h = "GET /v1/lock?nonce=BBBBBBBBBBBBBBBBBBBBBB&nonce=AAAAAAAAAAAAAAAAAAAAAA HTTP/1.1\r\n";
        assert_eq!(proof_nonce(h), Some("BBBBBBBBBBBBBBBBBBBBBB".to_string()));
        // Missing, malformed or absent means "no proof", never an error.
        assert_eq!(proof_nonce("GET /v1/lock HTTP/1.1\r\n"), None);
        assert_eq!(proof_nonce("GET /v1/lock?other=1 HTTP/1.1\r\n"), None);
        assert_eq!(proof_nonce("GET /v1/lock?nonce=short HTTP/1.1\r\n"), None);
        assert_eq!(proof_nonce("GET /v1/lock?nonce= HTTP/1.1\r\n"), None);
        assert_eq!(proof_nonce(""), None);
    }

    #[test]
    fn nonce_shape_matches_the_ts_rule() {
        assert!(is_valid_nonce(&"A".repeat(16)));
        assert!(is_valid_nonce(&"n".repeat(64)));
        assert!(is_valid_nonce("aZ09_-aZ09_-aZ09_-aZ09"));
        assert!(!is_valid_nonce(&"A".repeat(15)));
        assert!(!is_valid_nonce(&"A".repeat(65)));
        assert!(!is_valid_nonce(""));
        assert!(!is_valid_nonce("has a space inside"));
        assert!(!is_valid_nonce(&format!("{}=", "A".repeat(15))));
        assert!(!is_valid_nonce("unicode-nonce-éééé"));
    }

    #[test]
    fn domains_are_normalized_like_the_ts_signer() {
        let v = |xs: &[&str]| xs.iter().map(|s| s.to_string()).collect::<Vec<_>>();
        assert_eq!(
            normalize_proof_domains(&v(&["YouTube.com", " a_b.example.org ", "youtube.com"])),
            Some(v(&["a_b.example.org", "youtube.com"]))
        );
        assert_eq!(normalize_proof_domains(&v(&[])), Some(vec![]));
        for bad in [
            "bad domain",
            "-lead.example",
            "trail-.example",
            "a..b",
            "example.com.",
            ".example.com",
        ] {
            assert_eq!(normalize_proof_domains(&v(&[bad])), None, "{bad}");
        }
        assert_eq!(normalize_proof_domains(&v(&[" "])), None);
        assert_eq!(normalize_proof_domains(&v(&[&"a".repeat(254)])), None);
        let many = vec!["ok.example".to_string(); MAX_PROOF_DOMAINS + 1];
        assert_eq!(normalize_proof_domains(&many), None);
    }

    #[test]
    fn zulu_iso_shape_matches_the_verifier() {
        assert!(is_zulu_iso("2030-01-01T13:00:00Z"));
        assert!(is_zulu_iso("2030-01-01T13:00:00.1Z"));
        assert!(is_zulu_iso("2030-01-01T13:00:00.123Z"));
        for bad in [
            "",
            "soon",
            "2030-01-01",
            "2030-01-01T13:00:00", // no Z
            "2030-01-01T13:00:00+02:00", // the verifier only accepts Zulu
            "2030-01-01T13:00:00.Z",
            "2030-01-01T13:00:00.1234Z",
            "2030-01-01 13:00:00Z",
            "2030-01-01T13:00:00Zjunk",
        ] {
            assert!(!is_zulu_iso(bad), "{bad}");
        }
    }

    #[test]
    fn hmac_sha256_matches_the_rfc_4231_vectors() {
        let hex = |b: &[u8]| b.iter().map(|x| format!("{x:02x}")).collect::<String>();
        assert_eq!(
            hex(&hmac_sha256(&[0x0b; 20], b"Hi There")),
            "b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7"
        );
        assert_eq!(
            hex(&hmac_sha256(b"Jefe", b"what do ya want for nothing?")),
            "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843"
        );
        assert_eq!(
            hex(&hmac_sha256(&[0xaa; 20], &[0xdd; 50])),
            "773ea91e36800e46854db8ebd09181a72959098b3ef8c122d9635514ced565fe"
        );
        let key4 = (1u8..=25).collect::<Vec<u8>>();
        assert_eq!(
            hex(&hmac_sha256(&key4, &[0xcd; 50])),
            "82558a389a443c0ea4cc819899f2083a85f0faa3e578f8077a2e3ff46729665b"
        );
        // Keys longer than the block size are hashed first.
        assert_eq!(
            hex(&hmac_sha256(
                &[0xaa; 131],
                b"Test Using Larger Than Block-Size Key - Hash Key First"
            )),
            "60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54"
        );
        assert_eq!(
            hex(&hmac_sha256(
                &[0xaa; 131],
                b"This is a test using a larger than block-size key and a larger than block-size data. The key needs to be hashed before being used by the HMAC algorithm."
            )),
            "9b09ffa71b942fcb27635fbcd5b0e944bfdc63644f0713938a7f51535c3a35e2"
        );
    }

    #[test]
    fn b64url_has_no_padding_and_uses_the_url_alphabet() {
        assert_eq!(b64url(&[]), "");
        assert_eq!(b64url(&[0xff]), "_w");
        assert_eq!(b64url(&[0xff, 0xff]), "__8");
        assert_eq!(b64url(&[0xff, 0xff, 0xff]), "____");
        assert_eq!(b64url(b"hi"), "aGk");
        assert_eq!(b64url(&[0u8; 32]).len(), 43);
    }

    #[test]
    fn iso_from_unix_ms_matches_date_toisostring() {
        assert_eq!(iso_from_unix_ms(0), "1970-01-01T00:00:00.000Z");
        assert_eq!(
            iso_from_unix_ms(1_893_499_200_123),
            "2030-01-01T12:00:00.123Z"
        );
        assert_eq!(
            iso_from_unix_ms(951_868_800_000),
            "2000-03-01T00:00:00.000Z"
        );
        assert_eq!(
            iso_from_unix_ms(1_709_210_096_000),
            "2024-02-29T12:34:56.000Z"
        );
        // Negative values still produce a valid pre-epoch timestamp.
        assert_eq!(iso_from_unix_ms(-1), "1969-12-31T23:59:59.999Z");
    }

    #[test]
    fn canonical_string_matches_the_ts_layout_byte_for_byte() {
        let got = canonical_proof_string(
            "AAAAAAAAAAAAAAAAAAAAAA",
            "2030-01-01T12:00:00.123Z",
            "2030-01-01T12:01:00.123Z",
            true,
            Some("2030-01-01T13:00:00Z"),
            None,
            &["a_b.example.org".to_string(), "youtube.com".to_string()],
        );
        assert_eq!(
            got,
            "lh-focus-lock-proof\nv:1:1\nnonce:22:AAAAAAAAAAAAAAAAAAAAAA\nissuedAt:24:2030-01-01T12:00:00.123Z\nexpiresAt:24:2030-01-01T12:01:00.123Z\nactive:1:1\nendsAt:21:=2030-01-01T13:00:00Z\nhardCapAt:1:-\ndomains:1:2\nd:15:a_b.example.org\nd:11:youtube.com\n"
        );
    }

    // The exact vectors the TS signer (`signLockProof`) produces for key `pairing-token-123`,
    // nonce `AAAAAAAAAAAAAAAAAAAAAA`, now = 2030-01-01T12:00:00.123Z, ttl = 60 s. If the two
    // layouts ever drift, these fail.
    #[test]
    fn proof_mac_matches_the_ts_signer_for_an_active_lock() {
        let proof = build_lock_proof(
            "pairing-token-123",
            "AAAAAAAAAAAAAAAAAAAAAA",
            &ProofLock {
                active: true,
                ends_at: Some("2030-01-01T13:00:00Z".to_string()),
                domains: vec!["youtube.com".to_string(), "a_b.example.org".to_string()],
            },
            1_893_499_200_123,
        )
        .expect("proof");
        assert_eq!(proof["mac"], "z1pdNug03bM68LTFOHdzvlXnbHfdp06z7jOxEZV4T0U");
        assert_eq!(proof["v"], 1);
        assert_eq!(proof["nonce"], "AAAAAAAAAAAAAAAAAAAAAA");
        assert_eq!(proof["issuedAt"], "2030-01-01T12:00:00.123Z");
        assert_eq!(proof["expiresAt"], "2030-01-01T12:01:00.123Z");
        assert_eq!(proof["lock"]["active"], true);
        assert_eq!(proof["lock"]["endsAt"], "2030-01-01T13:00:00Z");
        assert!(proof["lock"]["hardCapAt"].is_null());
        // The verifier requires the signed list in canonical (sorted) form.
        assert_eq!(
            proof["lock"]["domains"],
            serde_json::json!(["a_b.example.org", "youtube.com"])
        );
    }

    #[test]
    fn proof_mac_matches_the_ts_signer_for_an_inactive_lock() {
        let proof = build_lock_proof(
            "pairing-token-123",
            "AAAAAAAAAAAAAAAAAAAAAA",
            &ProofLock {
                active: false,
                ends_at: None,
                domains: vec![],
            },
            1_893_499_200_123,
        )
        .expect("proof");
        assert_eq!(proof["mac"], "mNCXqzFTbgOYmwDMNT4DCzogypwht6w5V1ZgTk-EFF8");
        assert_eq!(proof["lock"]["active"], false);
        assert!(proof["lock"]["endsAt"].is_null());
    }

    #[test]
    fn bad_inputs_never_produce_a_proof() {
        let good = || ProofLock {
            active: true,
            ends_at: Some("2030-01-01T13:00:00Z".to_string()),
            domains: vec!["youtube.com".to_string()],
        };
        let nonce = "AAAAAAAAAAAAAAAAAAAAAA";
        assert!(build_lock_proof("", nonce, &good(), 0).is_none(), "empty token");
        assert!(build_lock_proof("tok", "short", &good(), 0).is_none(), "bad nonce");
        for bad_end in ["soon", "2030-01-01T13:00:00+02:00", "2030-01-01"] {
            let lock = ProofLock {
                ends_at: Some(bad_end.to_string()),
                ..good()
            };
            assert!(
                build_lock_proof("tok", nonce, &lock, 0).is_none(),
                "{bad_end}"
            );
        }
        let lock = ProofLock {
            domains: vec!["bad domain".to_string()],
            ..good()
        };
        assert!(build_lock_proof("tok", nonce, &lock, 0).is_none(), "bad domain");
    }
}
