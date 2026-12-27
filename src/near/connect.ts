import type { Pipe } from "./line";
import { NearLine } from "./line";
import type { Signal } from "./signal";
import { readSdp, writeSdp } from "./signal";

/** Browsers find the addresses of the local network at once. Waiting longer finds no more of them. */
const GATHER_MS = 2000;
const CONNECT_MS = 20_000;

/** One half of a meeting between two phones. */
interface Half {
  /** What the other phone must see. */
  signal: Signal;
  /** Forgets it, unless the two are already connected. */
  drop(): void;
}

export interface Invitation extends Half {
  /** Takes the answer the other phone shows. Resolves once they are connected. */
  accept(reply: Signal): Promise<NearLine>;
}

/** The host's half: an invitation for one other phone. */
export async function invite(code: string): Promise<Invitation> {
  const peer = newPeer();
  const line = lineOver(peer, peer.createDataChannel("table"));
  const signal = readSdp(await describe(peer), { kind: "offer", code });
  return {
    signal,
    drop: dropper(peer, line),
    accept: async (reply) => {
      await peer.setRemoteDescription({ type: "answer", sdp: writeSdp(reply) });
      const late = new Promise<never>((_, fail) =>
        setTimeout(() => fail(new Error("The phones cannot reach each other.")), CONNECT_MS),
      );
      return Promise.race([line, late]);
    },
  };
}

/** The guest's half: an answer to show the host, and the line once they have seen it. */
export async function answer(offer: Signal): Promise<Half & { line: Promise<NearLine> }> {
  const peer = newPeer();
  const line = new Promise<NearLine>((ready) =>
    peer.addEventListener("datachannel", ({ channel }) => void lineOver(peer, channel).then(ready)),
  );
  await peer.setRemoteDescription({ type: "offer", sdp: writeSdp(offer) });
  const signal = readSdp(await describe(peer), { kind: "answer", code: offer.code, id: offer.id });
  return { signal, line, drop: dropper(peer, line) };
}

/** No servers: everybody is on the same Wi-Fi or hotspot. */
const newPeer = () => new RTCPeerConnection({ iceServers: [] });

function dropper(peer: RTCPeerConnection, line: Promise<NearLine>) {
  let taken = false;
  void line.then(() => (taken = true));
  return () => {
    if (!taken) peer.close();
  };
}

/** Collects everything about this side first, because a QR code cannot send the rest later. */
async function describe(peer: RTCPeerConnection): Promise<string> {
  const { promise: gathered, resolve } = Promise.withResolvers<void>();
  peer.addEventListener("icegatheringstatechange", () => {
    if (peer.iceGatheringState === "complete") resolve();
  });
  setTimeout(resolve, GATHER_MS);
  await peer.setLocalDescription();
  await gathered;
  return peer.localDescription!.sdp;
}

/** Turns a data channel into a line, once it opens. */
async function lineOver(peer: RTCPeerConnection, channel: RTCDataChannel): Promise<NearLine> {
  const pipe: Pipe = {
    send: (text) => {
      if (channel.readyState === "open") channel.send(text);
    },
    close: () => {
      channel.close();
      // A moment for the goodbye to get through.
      setTimeout(() => peer.close(), 500);
    },
    onText: () => {},
    onEnd: () => {},
  };
  const line = new NearLine(pipe);
  channel.addEventListener("message", ({ data }) => pipe.onText(data as string));
  channel.addEventListener("close", () => pipe.onEnd());
  peer.addEventListener("connectionstatechange", () => {
    if (peer.connectionState === "failed") pipe.onEnd();
  });
  if (channel.readyState !== "open") {
    await new Promise((open) => channel.addEventListener("open", open, { once: true }));
  }
  return line;
}
