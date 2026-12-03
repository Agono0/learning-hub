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
    /// How many webview callers hold this socket open. Two panels can both ask for discovery, and
    /// whichever closes first must not take the socket away from the other one.
    holders: usize,
}

static OPEN: Mutex<Option<OpenSocket>> = Mutex::new(None);

/// One answer, as it came off the wire. The webview decodes it; this side never interprets it.
#[derive(Clone, serde::Serialize)]
pub struct DiscoveryPacket {
    pub bytes: Vec<u8>,
    /// The sender's address, for diagnostics only. It is never used as identity (DISC-073 rule 3).
    pub from: String,
}

/// What a close does to the holder count. The socket closes only when the last holder leaves, so one
/// panel unmounting never stops discovery for the other.
fn holders_after_close(holders: usize) -> usize {
    holders.saturating_sub(1)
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
    if let Some(current) = open.as_mut() {
        // A second caller joins the socket the first one opened and gets the same one back, which is
        // what makes two mounted panels harmless: one reader, one port, one stop flag.
        current.holders += 1;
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
    *open = Some(OpenSocket {
        socket,
        stop,
        holders: 1,
    });
    Ok(())
}

/// Sends one datagram to the mDNS group. The destination is not a parameter: there is no way to
/// make this socket talk to anywhere else.
fn send_to_group(packet: &[u8]) -> Result<(), String> {
    check_packet(packet.len())?;
    let open = OPEN.lock().map_err(|_| "discovery state is poisoned".to_string())?;
    let open = open
        .as_ref()
        .ok_or_else(|| "discovery is not open".to_string())?;
    open.socket
        .send_to(packet, SocketAddr::from((MDNS_GROUP, MDNS_PORT)))
        .map(|_| ())
        .map_err(|err| format!("discovery send: {err}"))
}

/// Sends one datagram to the mDNS group. The destination is not a parameter: there is no way to
/// make this socket talk to anywhere else.
#[tauri::command]
pub fn discovery_send(packet: Vec<u8>) -> Result<(), String> {
    send_to_group(&packet)
}

/// Announces a service this device is serving (LSYN-017 rule 1: bind first, advertise second).
///
/// The packet is built in `packages/core/src/discovery`, which owns the wire codec and its tests, so
/// this command carries bytes rather than building a second encoder. It exists beside
/// `discovery_send` because the panel's host side asks for it by name, and it goes out through the
/// same single send path: same group, same port, same size cap.
#[tauri::command]
pub fn discovery_announce(packet: Vec<u8>) -> Result<(), String> {
    send_to_group(&packet)
}

#[tauri::command]
pub fn discovery_close() -> Result<(), String> {
    let mut open = OPEN.lock().map_err(|_| "discovery state is poisoned".to_string())?;
    let Some(current) = open.as_mut() else {
        // Closing something that is not open is not an error: a panel that unmounts twice is fine.
        return Ok(());
    };
    current.holders = holders_after_close(current.holders);
    if current.holders > 0 {
        // Another caller still holds it: discovery keeps running and this one just stops listening.
        return Ok(());
    }
    if let Some(closing) = open.take() {
        closing.stop.store(true, Ordering::Relaxed);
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
    fn a_holder_count_never_closes_a_socket_another_caller_still_holds() {
        // Two opens then one close leaves a holder, which is the case two mounted panels create.
        assert_eq!(holders_after_close(2), 1);
        // The last close ends it, and closing more times than opened cannot underflow.
        assert_eq!(holders_after_close(1), 0);
        assert_eq!(holders_after_close(0), 0);
    }

    #[test]
    fn an_announcement_is_held_to_the_same_caps_as_a_query() {
        assert!(check_packet(0).is_err());
        assert!(check_packet(MAX_PACKET + 1).is_err());
        assert!(check_packet(MAX_PACKET).is_ok());
    }

    #[test]
    fn sending_without_an_open_socket_is_refused() {
        // Nothing opened a socket in this test, so the send must say so instead of pretending.
        assert!(discovery_send(vec![0u8; 12]).is_err());
    }
}
