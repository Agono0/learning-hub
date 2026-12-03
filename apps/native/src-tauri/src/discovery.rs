//! Local network discovery for the native shell (spec 26 DISC-001, DISC-004, DISC-010).
//!
//! Discovery is about the network the user is actually on, and the only component guaranteed to be
//! on it is this shell. The webview cannot open a multicast socket, so the socket lives here and the
//! webview only reads what arrives.
//!
//! The surface is deliberately two commands and one event:
//! - `discovery_start` binds an ephemeral UDP port, joins nothing, and asks for our one service type
//!   with the unicast-response bit set, so responders answer this socket directly. The question is
//!   built here, not passed in: a caller cannot make this socket send arbitrary bytes.
//! - `discovery_stop` ends the loop and closes the socket.
//! - `discovery://packet` carries the bytes of each answer to the webview, which decodes them with
//!   the wire codec the tests cover (`packages/core/src/discovery/wire.ts`). Parsing lives in one
//!   place instead of two.
//!
//! There is no send path from the webview, no advertise path, and no record cache here. Advertising
//! is what a session does (LSYN-017), and a session that is not open must not be claimed by a switch.

use std::net::{Ipv4Addr, SocketAddr, UdpSocket};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use tauri::{AppHandle, Emitter};

/// The mDNS group and port every responder listens on (DISC-001 Data).
const MDNS_GROUP: Ipv4Addr = Ipv4Addr::new(224, 0, 0, 251);
const MDNS_PORT: u16 = 5353;
/// `_learninghub-sync._tcp.local` as labels; the same type `SERVICE_TYPE` names in core (DISC-065).
const SERVICE_LABELS: [&str; 3] = ["_learninghub-sync", "_tcp", "local"];
/// One question every few seconds is enough for a device list a person is looking at (DISC-010).
const QUERY_INTERVAL: Duration = Duration::from_secs(6);
/// How long one cycle listens before asking again.
const READ_WINDOW: Duration = Duration::from_millis(1200);
const MAX_PACKET: usize = 9000;

/// The stop flag of the running loop, if one is running. One loop per shell: a second start is a
/// no-op rather than a second socket (DISC-010 rule 6 keeps scans from stacking).
static RUNNING: Mutex<Option<Arc<AtomicBool>>> = Mutex::new(None);

/// One answer, as it came off the wire. The webview decodes it; this side never interprets it.
#[derive(Clone, serde::Serialize)]
pub struct DiscoveryPacket {
    pub bytes: Vec<u8>,
    /// The responder's address, for diagnostics only. It is never used as identity (DISC-073 rule 3).
    pub from: String,
}

/// A DNS question for our service type: PTR, class IN, unicast response requested.
fn query_packet() -> Vec<u8> {
    let mut packet = Vec::with_capacity(64);
    // id 0, flags 0, one question, no answers, no authority, no additionals.
    packet.extend_from_slice(&[0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
    for label in SERVICE_LABELS {
        packet.push(label.len() as u8);
        packet.extend_from_slice(label.as_bytes());
    }
    packet.push(0);
    packet.extend_from_slice(&[0, 12]); // PTR
    packet.extend_from_slice(&[0x80, 0x01]); // IN, with the unicast-response bit
    packet
}

#[tauri::command]
pub fn discovery_start(app: AppHandle) -> Result<(), String> {
    let mut running = RUNNING
        .lock()
        .map_err(|_| "discovery state is poisoned".to_string())?;
    if running.is_some() {
        return Ok(());
    }
    let socket = UdpSocket::bind((Ipv4Addr::UNSPECIFIED, 0))
        .map_err(|err| format!("discovery socket: {err}"))?;
    socket
        .set_read_timeout(Some(READ_WINDOW))
        .map_err(|err| format!("discovery read timeout: {err}"))?;
    let stop = Arc::new(AtomicBool::new(false));
    let worker = Arc::clone(&stop);
    std::thread::spawn(move || {
        let question = query_packet();
        let target = SocketAddr::from((MDNS_GROUP, MDNS_PORT));
        while !worker.load(Ordering::Relaxed) {
            if socket.send_to(&question, target).is_err() {
                break;
            }
            let window_ends = Instant::now() + READ_WINDOW;
            let mut buffer = [0u8; MAX_PACKET];
            while Instant::now() < window_ends && !worker.load(Ordering::Relaxed) {
                match socket.recv_from(&mut buffer) {
                    Ok((len, from)) if len > 0 => {
                        let packet = DiscoveryPacket {
                            bytes: buffer[..len].to_vec(),
                            from: from.ip().to_string(),
                        };
                        let _ = app.emit("discovery://packet", packet);
                    }
                    // A zero-length datagram is not an answer; keep listening.
                    Ok(_) => {}
                    // A read timeout ends this window; any other error ends the loop.
                    Err(err)
                        if err.kind() == std::io::ErrorKind::WouldBlock
                            || err.kind() == std::io::ErrorKind::TimedOut =>
                    {
                        break;
                    }
                    Err(_) => return,
                }
            }
            // Wait out the rest of the interval, so a stop does not wait for the full period.
            let pause = QUERY_INTERVAL.saturating_sub(READ_WINDOW);
            let next = Instant::now() + pause;
            while Instant::now() < next && !worker.load(Ordering::Relaxed) {
                std::thread::sleep(Duration::from_millis(100));
            }
        }
    });
    *running = Some(stop);
    Ok(())
}

#[tauri::command]
pub fn discovery_stop() -> Result<(), String> {
    let mut running = RUNNING
        .lock()
        .map_err(|_| "discovery state is poisoned".to_string())?;
    if let Some(stop) = running.take() {
        stop.store(true, Ordering::Relaxed);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_question_asks_for_our_service_type_once() {
        let packet = query_packet();
        // Header: one question, nothing else.
        assert_eq!(&packet[..12], &[0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
        // Walk the labels instead of hardcoding their offsets: `_learninghub-sync` is seventeen
        // bytes, not sixteen, and a length typed by hand is how this test failed the first time the
        // shell was ever compiled.
        let mut cursor = 12;
        for label in SERVICE_LABELS {
            assert_eq!(packet[cursor] as usize, label.len());
            cursor += 1;
            assert_eq!(&packet[cursor..cursor + label.len()], label.as_bytes());
            cursor += label.len();
        }
        // The root label ends the name; then PTR, IN, unicast response requested.
        assert_eq!(packet[cursor], 0);
        assert_eq!(&packet[cursor + 1..], &[0, 12, 0x80, 0x01]);
        // Nothing may follow the question.
        assert_eq!(packet.len(), cursor + 5);
    }
}
