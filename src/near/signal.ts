import { CODE_LENGTH, ROOM_CODE } from "../session/protocol";

/**
 * What two browsers must know about each other before they can talk directly, short enough for a QR code.
 * Browsers write this as SDP, a kilobyte of text that is the same every time except for the parts below.
 */
export interface Signal {
  /** An invitation from the host, or the answer to one. */
  kind: "offer" | "answer";
  code: string;
  /** The invitation this belongs to. An answer to an old one cannot work. */
  id: string;
  user: string;
  password: string;
  /** SHA-256 of the certificate, as bytes. */
  fingerprint: Uint8Array;
  /** Where this browser listens on the local network. */
  addresses: { host: string; port: number }[];
}

const KINDS = { offer: "o", answer: "a" } as const;
/** Not used by anything it separates. */
const SPLIT = "~";
/** More would only make the QR code harder to scan. */
const MOST_ADDRESSES = 3;
/** Browsers hide the address behind such a name until somebody allows the camera. */
const HIDDEN = /^([\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12})\.local$/i;
const ID_LENGTH = 4;

const toBase64 = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
const fromBase64 = (text: string) =>
  Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (letter) => letter.charCodeAt(0));
const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
const fromHex = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));

/** Takes the parts that matter out of a browser's own description. */
export function readSdp(sdp: string, { kind, code, id }: Pick<Signal, "kind" | "code"> & { id?: string }): Signal {
  const field = (name: string) => new RegExp(`^a=${name}:(.+?)\\s*$`, "m").exec(sdp)?.[1] ?? "";
  const user = field("ice-ufrag");
  const addresses = [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)]
    .map(([, host, port]) => ({ host: host!, port: Number(port) }))
    // Home networks and hotspots all speak IPv4, and its addresses are shorter.
    .filter(({ host }) => !host.includes(":"))
    .slice(0, MOST_ADDRESSES);
  return {
    kind,
    code,
    id: id ?? user.slice(0, ID_LENGTH),
    user,
    password: field("ice-pwd"),
    fingerprint: fromHex(/^a=fingerprint:sha-256 (\S+)/im.exec(sdp)?.[1]?.replaceAll(":", "") ?? ""),
    addresses,
  };
}

/** Writes the description that the other browser would have sent. */
export function writeSdp({ kind, user, password, fingerprint, addresses }: Signal): string {
  const lines = [
    "v=0",
    "o=- 1 2 IN IP4 127.0.0.1",
    "s=-",
    "t=0 0",
    "a=group:BUNDLE 0",
    "m=application 9 UDP/DTLS/SCTP webrtc-datachannel",
    "c=IN IP4 0.0.0.0",
    `a=ice-ufrag:${user}`,
    `a=ice-pwd:${password}`,
    `a=fingerprint:sha-256 ${toHex(fingerprint).join(":").toUpperCase()}`,
    `a=setup:${kind === "offer" ? "actpass" : "active"}`,
    "a=mid:0",
    "a=sctp-port:5000",
    "a=max-message-size:65536",
    ...addresses.map(({ host, port }, i) => `a=candidate:${i + 1} 1 udp ${2130706431 - i} ${host} ${port} typ host`),
  ];
  return `${lines.join("\r\n")}\r\n`;
}

export function pack({ kind, code, id, user, password, fingerprint, addresses }: Signal): string {
  const places = addresses.map(({ host, port }) => {
    const hidden = HIDDEN.exec(host)?.[1];
    const where = hidden ? `*${toBase64(fromHex(hidden.replaceAll("-", "")))}` : host;
    return `${where}:${port.toString(36)}`;
  });
  return [KINDS[kind] + code + id, user, password, toBase64(fingerprint), ...places].join(SPLIT);
}

/** Null for anything that is not a signal: a camera sees all kinds of codes. */
export function unpack(text: string): Signal | null {
  const [head = "", user, password, fingerprint, ...places] = text.split(SPLIT);
  const kind = head[0] === KINDS.offer ? "offer" : head[0] === KINDS.answer ? "answer" : null;
  const code = head.slice(1, 1 + CODE_LENGTH);
  const id = head.slice(1 + CODE_LENGTH);
  if (!kind || !ROOM_CODE.test(code) || id.length !== ID_LENGTH) return null;
  // These end up in a description, so they may not smuggle in lines of their own.
  if (![user, password].every((part) => part && /^[\w+/-]{4,256}$/.test(part))) return null;
  try {
    const print = fromBase64(fingerprint ?? "");
    const addresses = places.map(readPlace);
    if (print.length !== 32 || addresses.length === 0) return null;
    return { kind, code, id, user: user!, password: password!, fingerprint: print, addresses };
  } catch {
    return null;
  }
}

/** What the QR codes hold. A phone's own camera opens it as a page. */
export const toLink = (signal: Signal) => `${window.location.origin}/near#${pack(signal)}`;
export const readLink = (text: string) => unpack(text.slice(text.indexOf("#") + 1));

function readPlace(place: string) {
  const at = place.lastIndexOf(":");
  const [where, port] = [place.slice(0, at), Number.parseInt(place.slice(at + 1), 36)];
  if (!(port > 0 && port < 65536)) throw new Error("Not a port.");
  if (where.startsWith("*")) {
    const hex = toHex(fromBase64(where.slice(1))).join("");
    const host = hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5.local");
    if (!HIDDEN.test(host)) throw new Error("Not a name.");
    return { host, port };
  }
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(where)) throw new Error("Not an address.");
  return { host: where, port };
}
