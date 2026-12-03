//! Local network discovery for the native shell (spec 26 DISC-001, DISC-004, DISC-010).
//!
//! Discovery is about the network the user is actually on, and the only component guaranteed to be
//! on it is this shell: a webview cannot open a multicast socket. So the socket lives here and the
//! webview supplies the packets.
//!
//! The surface is three commands and one event:
//! - `discovery_open` binds an ephemeral UDP port and starts reading. Nothing is sent until the
//!   webview asks.
//! - `discovery_send` writes one datagram to the mDNS group and port, and nowhere else: the
//!   destination is a constant in this file, so the payload is the only thing a caller chooses. The
//!   packets themselves come from `packages/core/src/discovery`, which already builds questions,
//!   announcements and answers with the codec its tests cover. There is no second wire builder here.
//! - `discovery_close` stops the reader and closes the socket.
//! - `discovery://packet` carries each datagram that arrives to the webview, which decodes it.
//!
//! What this shell does not do: no record cache, no query schedule, no decision about when to
//! advertise. Advertising belongs to a session (LSYN-017), and that decision stays in core with the
//! listener that makes it true.

use std::net::{Ipv4Addr, SocketAddr, UdpSocket};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use tauri::{AppHandle, Emitter};

/// The mDNS group and port every responder listens on (DISC-001 Data).
const MDNS_GROUP: Ipv4Addr = Ipv4Addr::new(224, 0, 0, 251);
const MDNS_PORT: u16 = 5353;
/// Short enough that a close is not felt, long enough that an idle socket costs nothing.
const READ_TIMEOUT: Duration = Duration::from_millis(250);
/// One datagram ceiling, above the largest response a full record set produces.
const MAX_PACKET: usize = 9000;

/// The open socket and the reader's stop flag. One socket per shell.
struct OpenSocket {
    socket: Arc<UdpSocket>,
    stop: Arc<AtomicBool>,
}

static OPEN: Mutex<Option<OpenSocket>> = Mutex::new(None);

/// One answer, as it came off the wire. The webview decodes it; this side never interprets it.
#[derive(Clone, serde::Serialize)]
pub struct DiscoveryPacket {
    pub bytes: Vec<u8>,
    /// The sender's address, for diagnostics only. It is never used as identity (DISC-073 rule 3).
    pub from: String,
}

fn check_packet(len: usize) -> Result<(), String> {
    if len == 0 {
        return Err("refusing to send an empty packet".to_string());
    }
    if len > MAX_PACKET {
        return Err(format!("packet is {len} bytes, over the {MAX_PACKET} byte limit"));
    }
    Ok(())
}

#[tauri::command]
pub fn discovery_open(app: AppHandle) -> Result<(), String> {
    let mut open = OPEN.lock().map_err(|_| "discovery state is poisoned".to_string())?;
    if open.is_some() {
        return Ok(());
    }
    let socket = UdpSocket::bind((Ipv4Addr::UNSPECIFIED, 0))
        .map_err(|err| format!("discovery socket: {err}"))?;
    socket
        .set_read_timeout(Some(READ_TIMEOUT))
        .map_err(|err| format!("discovery read timeout: {err}"))?;
    let socket = Arc::new(socket);
    let stop = Arc::new(AtomicBool::new(false));
    let reader_socket = Arc::clone(&socket);
    let reader_stop = Arc::clone(&stop);
    std::thread::spawn(move || {
        let mut buffer = [0u8; MAX_PACKET];
        while !reader_stop.load(Ordering::Relaxed) {
            match reader_socket.recv_from(&mut buffer) {
                Ok((len, from)) if len > 0 => {
                    let packet = DiscoveryPacket {
                        bytes: buffer[..len].to_vec(),
                        from: from.ip().to_string(),
                    };
                    let _ = app.emit("discovery://packet", packet);
                }
                // A zero-length datagram is not a packet; a timeout is the idle case.
                Ok(_) => {}
                Err(err)
                    if err.kind() == std::io::ErrorKind::WouldBlock
                        || err.kind() == std::io::ErrorKind::TimedOut => {}
                Err(_) => return,
            }
        }
    });
    *open = Some(OpenSocket { socket, stop });
    Ok(())
}

/// Sends one datagram to the mDNS group. The destination is not a parameter: there is no way to
/// make this socket talk to anywhere else.
#[tauri::command]
pub fn discovery_send(packet: Vec<u8>) -> Result<(), String> {
    check_packet(packet.len())?;
    let open = OPEN.lock().map_err(|_| "discovery state is poisoned".to_string())?;
    let open = open
        .as_ref()
        .ok_or_else(|| "discovery is not open".to_string())?;
    open.socket
        .send_to(&packet, SocketAddr::from((MDNS_GROUP, MDNS_PORT)))
        .map(|_| ())
        .map_err(|err| format!("discovery send: {err}"))
}

#[tauri::command]
pub fn discovery_close() -> Result<(), String> {
    let mut open = OPEN.lock().map_err(|_| "discovery state is poisoned".to_string())?;
    if let Some(current) = open.take() {
        current.stop.store(true, Ordering::Relaxed);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_empty_packet_is_refused() {
        assert!(check_packet(0).is_err());
    }

    #[test]
    fn a_packet_over_the_limit_is_refused() {
        assert!(check_packet(MAX_PACKET).is_ok());
        assert!(check_packet(MAX_PACKET + 1).is_err());
    }

    #[test]
    fn sending_without_an_open_socket_is_refused() {
        // Nothing opened a socket in this test, so the send must say so instead of pretending.
        assert!(discovery_send(vec![0u8; 12]).is_err());
    }
}
