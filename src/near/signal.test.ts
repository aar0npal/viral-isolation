import { expect, test } from "bun:test";
import { encodeQR } from "qr";
import { decodeQR } from "qr/decode.js";
import { pack, readSdp, unpack, writeSdp } from "./signal";

const PRINT = Array.from({ length: 32 }, (_, i) => (i * 7).toString(16).padStart(2, "0").toUpperCase()).join(":");
/** As Chrome writes it, with the address hidden. */
const CHROME = `v=0\r
o=- 4611731400430051336 2 IN IP4 127.0.0.1\r
s=-\r
t=0 0\r
a=group:BUNDLE 0\r
m=application 50123 UDP/DTLS/SCTP webrtc-datachannel\r
c=IN IP4 0.0.0.0\r
a=candidate:1 1 udp 2113937151 1f4712db-ea17-4bcf-a596-105139dfd8bf.local 50123 typ host generation 0\r
a=candidate:2 1 udp 2113939711 2001:db8::1 50124 typ host generation 0\r
a=candidate:3 1 udp 2113937151 192.168.43.1 50125 typ host generation 0\r
a=candidate:4 1 tcp 1518280447 192.168.43.1 9 typ host tcptype active\r
a=ice-ufrag:9Kx+\r
a=ice-pwd:2Yw/8bqVw1kM0Z3cR5tN7uPe\r
a=fingerprint:sha-256 ${PRINT}\r
a=setup:actpass\r
a=mid:0\r
a=sctp-port:5000\r
`;

const offer = () => readSdp(CHROME, { kind: "offer", code: "AB2C" });

test("keeps what the other browser needs, and nothing else", () => {
  const signal = offer();
  expect(signal.addresses).toEqual([
    { host: "1f4712db-ea17-4bcf-a596-105139dfd8bf.local", port: 50123 },
    { host: "192.168.43.1", port: 50125 },
  ]);
  expect(readSdp(writeSdp(signal), { kind: "offer", code: "AB2C" })).toEqual(signal);
  expect(writeSdp(signal)).toContain(PRINT);
});

test("survives the trip through a QR code and a camera", () => {
  const link = `https://viral-isolation.example.com/near#${pack(offer())}`;
  expect(link.length).toBeLessThan(230);
  const rows = encodeQR(link, "raw", { ecc: "low", border: 4 });
  const scale = 6;
  const size = rows.length * scale;
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (rows[Math.floor(y / scale)]![Math.floor(x / scale)]) data.fill(0, (y * size + x) * 4, (y * size + x) * 4 + 3);
    }
  const seen = decodeQR({ width: size, height: size, data });
  expect(seen).toBe(link);
  expect(unpack(seen.split("#")[1]!)).toEqual(offer());
});

test("refuses everything else a camera may see", () => {
  const good = pack(offer());
  expect(unpack("")).toBeNull();
  expect(unpack("https://example.com")).toBeNull();
  expect(unpack(good.replace("oAB2C", "xAB2C"))).toBeNull();
  expect(unpack(good.replace("2Yw/", "2Yw\r\na=evil:"))).toBeNull();
  expect(unpack(good.replace("192.168.43.1", "example.com"))).toBeNull();
  expect(unpack(good.split("~").slice(0, 4).join("~"))).toBeNull();
});
