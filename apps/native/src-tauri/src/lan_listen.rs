//! The LAN listener socket for the native shell (spec 26-local-sync LSYN-017).
//!
//! `LanSessionServer` in `packages/core` holds every rule and no socket. The Next server plugs a
//! `node:http` bridge into it; a webview has no `node:http`, so the socket lives here and the engine
//! runs in the hub worker, where the database and the pair-key store already are.
//!
//! The surface is deliberately narrow:
//! - `lan_listen_start` binds port 0 on every interface and reports the granted port, because a LAN
//!   peer is not on loopback (LSYN-017 rule 1).
//! - `lan://connection` announces one accepted connection with its id and peer address.
//! - `lan_read`, `lan_write` and `lan_close` are the three calls a `LanConnection` makes.
//! - `lan_listen_stop` closes the listener and every connection still open on it.
//!
//! What this file does not do: it does not parse the sync routes, decide who may connect, count
//! slots or compare proofs. All of that is `LanSessionServer` and `SessionAdmission`, so there is one
//! implementation of the rules and this is only the socket. A connection that arrives here has been
//! admitted by nothing yet; the engine closes it if it cannot prove itself.

use std::collections::HashMap;
use std::io::{ErrorKind, Read, Write};
use std::net::{Ipv4Addr, Shutdown, SocketAddr, TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use tauri::{AppHandle, Emitter};

/// Hard ceiling on connections held open by this socket. The engine admits sixteen (LSYN-017 rule 3);
/// this only stops a flood from pinning an unbounded number of file handles before it sees them.
const MAX_HELD_CONNECTIONS: usize = 64;
/// The head cap the engine enforces, mirrored so one read can hold a whole head (LSYN-017 rule 3).
const MAX_READ: usize = 8 * 1024;
/// How long the accept loop sleeps between stop checks.
const ACCEPT_POLL: Duration = Duration::from_millis(100);

struct ListenerState {
    listener: Arc<TcpListener>,
    stop: Arc<AtomicBool>,
    port: u16,
}

static LISTENER: Mutex<Option<ListenerState>> = Mutex::new(None);
static CONNECTIONS: Mutex<Option<HashMap<u64, Arc<TcpStream>>>> = Mutex::new(None);
static NEXT_ID: AtomicU64 = AtomicU64::new(1);

/// One accepted connection, as the engine sees it first.
#[derive(Clone, serde::Serialize)]
pub struct LanConnectionOpened {
    pub id: u64,
    /// The peer's address, for diagnostics. Identity is the proof, never the address (DISC-073 rule 3).
    pub peer: String,
}

/// The reason line for a status the engine asked for, so a response is well formed even when the
/// engine only supplied a code.
fn status_text(status: u16) -> &'static str {
    match status {
        200 => "OK",
        201 => "Created",
        204 => "No Content",
        400 => "Bad Request",
        401 => "Unauthorized",
        403 => "Forbidden",
        404 => "Not Found",
        409 => "Conflict",
        413 => "Payload Too Large",
        422 => "Unprocessable Content",
        429 => "Too Many Requests",
        500 => "Internal Server Error",
        _ => "OK",
    }
}

/// A response as bytes: status line, headers, the length the body actually has, then the body.
/// `Content-Length` is written here rather than trusted from the engine, so a body and its declared
/// length cannot disagree on the wire.
fn response_bytes(status: u16, headers: &[(String, String)], body: &[u8]) -> Vec<u8> {
    let mut out = Vec::with_capacity(64 + body.len());
    out.extend_from_slice(format!("HTTP/1.1 {status} {}\r\n", status_text(status)).as_bytes());
    for (name, value) in headers {
        let lower = name.to_ascii_lowercase();
        if lower == "content-length" || lower == "connection" {
            continue;
        }
        out.extend_from_slice(format!("{name}: {value}\r\n").as_bytes());
    }
    out.extend_from_slice(format!("Content-Length: {}\r\n", body.len()).as_bytes());
    out.extend_from_slice(b"Connection: close\r\n\r\n");
    out.extend_from_slice(body);
    out
}

fn connections() -> std::sync::MutexGuard<'static, Option<HashMap<u64, Arc<TcpStream>>>> {
    let mut guard = CONNECTIONS.lock().unwrap_or_else(|err| err.into_inner());
    if guard.is_none() {
        *guard = Some(HashMap::new());
    }
    guard
}

/// Reads until a whole request is here: a complete head and, when it declares one, its body. A
/// caller asking for a head gets head and body together, which is what `parseRequestHead` reads.
fn read_request(
    stream: &TcpStream,
    limit_bytes: usize,
    deadline_ms: u64,
) -> std::io::Result<Vec<u8>> {
    let limit = limit_bytes.clamp(1, MAX_READ);
    let deadline = Instant::now() + Duration::from_millis(deadline_ms.clamp(1, 30_000));
    let mut buffer = Vec::with_capacity(limit.min(2048));
    let mut chunk = [0u8; 2048];
    // `Read` is implemented for `&TcpStream`, so the binding has to be mutable to call it.
    let mut reader = stream;
    loop {
        if let Some(end) = find_head_end(&buffer) {
            match declared_length(&buffer[..end]) {
                Some(length) if buffer.len() < end + length => {}
                _ => return Ok(buffer),
            }
        }
        let remaining = deadline.saturating_duration_since(Instant::now());
        if remaining.is_zero() {
            return Ok(buffer);
        }
        reader.set_read_timeout(Some(remaining))?;
        match reader.read(&mut chunk) {
            Ok(0) => return Ok(buffer),
            Ok(read) => {
                buffer.extend_from_slice(&chunk[..read]);
                if buffer.len() > limit {
                    return Ok(buffer);
                }
            }
            Err(err)
                if err.kind() == ErrorKind::WouldBlock || err.kind() == ErrorKind::TimedOut =>
            {
                return Ok(buffer)
            }
            Err(err) => return Err(err),
        }
    }
}

fn find_head_end(buffer: &[u8]) -> Option<usize> {
    buffer
        .windows(4)
        .position(|window| window == b"\r\n\r\n")
        .map(|at| at + 4)
}

fn declared_length(head: &[u8]) -> Option<usize> {
    let text = String::from_utf8_lossy(head);
    for line in text.split("\r\n").skip(1) {
        let (name, value) = line.split_once(':')?;
        if name.eq_ignore_ascii_case("content-length") {
            return value.trim().parse::<usize>().ok();
        }
    }
    None
}

#[tauri::command]
pub fn lan_listen_start(app: AppHandle) -> Result<u16, String> {
    let mut listener = LISTENER
        .lock()
        .map_err(|_| "listener state is poisoned".to_string())?;
    if let Some(state) = listener.as_ref() {
        return Ok(state.port);
    }
    let bound = TcpListener::bind((Ipv4Addr::UNSPECIFIED, 0))
        .map_err(|err| format!("lan listener: {err}"))?;
    bound
        .set_nonblocking(true)
        .map_err(|err| format!("lan listener mode: {err}"))?;
    let port = bound
        .local_addr()
        .map_err(|err| format!("lan listener address: {err}"))?
        .port();
    let listener_arc = Arc::new(bound);
    let stop = Arc::new(AtomicBool::new(false));
    let accept_arc = Arc::clone(&listener_arc);
    let accept_stop = Arc::clone(&stop);
    std::thread::spawn(move || {
        while !accept_stop.load(Ordering::Relaxed) {
            match accept_arc.accept() {
                Ok((stream, address)) => {
                    let id = NEXT_ID.fetch_add(1, Ordering::Relaxed);
                    let peer = match address {
                        SocketAddr::V4(v4) => v4.ip().to_string(),
                        SocketAddr::V6(v6) => v6.ip().to_string(),
                    };
                    let held = {
                        let mut guard = connections();
                        let map = guard.as_mut().expect("connections map");
                        if map.len() >= MAX_HELD_CONNECTIONS {
                            None
                        } else {
                            stream.try_clone().ok().map(|clone| {
                                map.insert(id, Arc::new(clone));
                                id
                            })
                        }
                    };
                    if held.is_none() {
                        // Nothing holds it, so nothing is told about it.
                        let _ = stream.shutdown(Shutdown::Both);
                        continue;
                    }
                    let _ = app.emit("lan://connection", LanConnectionOpened { id, peer });
                }
                Err(err) if err.kind() == ErrorKind::WouldBlock => {
                    std::thread::sleep(ACCEPT_POLL);
                }
                Err(_) => return,
            }
        }
    });
    *listener = Some(ListenerState {
        listener: listener_arc,
        stop,
        port,
    });
    Ok(port)
}

/// One `LanConnection.read`: at most `limitBytes`, within `deadlineMs`. An empty result means the
/// peer closed or the deadline passed with nothing to read.
#[tauri::command]
pub fn lan_read(id: u64, limit_bytes: usize, deadline_ms: u64) -> Result<Vec<u8>, String> {
    let stream = {
        let guard = connections();
        let map = guard.as_ref().expect("connections map");
        map.get(&id)
            .cloned()
            .ok_or_else(|| "no such connection".to_string())?
    };
    read_request(&stream, limit_bytes, deadline_ms).map_err(|err| format!("lan read: {err}"))
}

/// One `LanConnection.write`: a whole HTTP response. The socket closes with the session.
#[tauri::command]
pub fn lan_write(
    id: u64,
    status: u16,
    headers: HashMap<String, String>,
    body: Vec<u8>,
) -> Result<(), String> {
    let stream = {
        let guard = connections();
        let map = guard.as_ref().expect("connections map");
        map.get(&id)
            .cloned()
            .ok_or_else(|| "no such connection".to_string())?
    };
    let pairs: Vec<(String, String)> = headers.into_iter().collect();
    let bytes = response_bytes(status, &pairs, &body);
    let mut stream_ref = &*stream;
    stream_ref
        .write_all(&bytes)
        .map_err(|err| format!("lan write: {err}"))?;
    stream_ref
        .flush()
        .map_err(|err| format!("lan write: {err}"))
}

/// One `LanConnection.close`: shut it down and forget it.
#[tauri::command]
pub fn lan_close(id: u64) -> Result<(), String> {
    let removed = {
        let mut guard = connections();
        let map = guard.as_mut().expect("connections map");
        map.remove(&id)
    };
    if let Some(stream) = removed {
        let _ = stream.shutdown(Shutdown::Both);
    }
    Ok(())
}

/// Closes the listener and every connection still open on it, which is what a session end does
/// (LSYN-017 rule 5). The engine also keeps the port out of circulation for a minute.
#[tauri::command]
pub fn lan_listen_stop() -> Result<(), String> {
    let mut listener = LISTENER
        .lock()
        .map_err(|_| "listener state is poisoned".to_string())?;
    if let Some(state) = listener.take() {
        state.stop.store(true, Ordering::Relaxed);
    }
    let mut guard = connections();
    if let Some(map) = guard.as_mut() {
        for (_, stream) in map.drain() {
            let _ = stream.shutdown(Shutdown::Both);
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_response_declares_the_length_of_the_body_it_carries() {
        let bytes = response_bytes(
            200,
            &[("Content-Type".to_string(), "application/json".to_string())],
            b"{}",
        );
        let text = String::from_utf8(bytes).expect("utf8");
        assert!(text.starts_with("HTTP/1.1 200 OK\r\n"));
        assert!(text.contains("Content-Type: application/json\r\n"));
        assert!(text.contains("Content-Length: 2\r\n"));
        assert!(text.ends_with("\r\n\r\n{}"));
    }

    #[test]
    fn a_response_never_carries_two_lengths() {
        let bytes = response_bytes(204, &[("Content-Length".to_string(), "999".to_string())], b"");
        let text = String::from_utf8(bytes).expect("utf8");
        assert_eq!(text.matches("Content-Length:").count(), 1);
        assert!(text.contains("Content-Length: 0\r\n"));
    }

    #[test]
    fn a_head_is_read_whole_with_its_body() {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).expect("bind");
        let port = listener.local_addr().expect("addr").port();
        let writer = std::thread::spawn(move || {
            let mut client = TcpStream::connect((Ipv4Addr::LOCALHOST, port)).expect("connect");
            client
                .write_all(b"POST /sync/ack HTTP/1.1\r\nContent-Length: 2\r\n\r\n{}")
                .expect("write");
            client
        });
        let (stream, _) = listener.accept().expect("accept");
        let bytes = read_request(&stream, MAX_READ, 1000).expect("read");
        let text = String::from_utf8_lossy(&bytes);
        assert!(text.starts_with("POST /sync/ack HTTP/1.1\r\n"));
        assert!(text.ends_with("{}"));
        let _ = writer.join();
    }

    #[test]
    fn a_declared_length_is_found_case_insensitively() {
        assert_eq!(
            declared_length(b"POST /x HTTP/1.1\r\ncontent-length: 12\r\n\r\n"),
            Some(12)
        );
        assert_eq!(declared_length(b"GET /x HTTP/1.1\r\n\r\n"), None);
    }
}
