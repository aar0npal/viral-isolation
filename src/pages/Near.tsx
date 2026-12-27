import { useEffect, useEffectEvent, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useWakeLock } from "../hud/useWakeLock";
import { answer } from "../near/connect";
import { Door } from "../near/Door";
import type { NearGame } from "../near/game";
import { currentGame, hangUp, host, join, leave } from "../near/game";
import type { NearLine } from "../near/line";
import { Scanner } from "../near/Scanner";
import type { Signal } from "../near/signal";
import { readLink, toLink } from "../near/signal";
import { hasKeptTable } from "../near/table";
import { keepEverything, useKept } from "../offline";
import { NAME_LENGTH } from "../session/protocol";
import { OnlineTable } from "../setup/OnlineTable";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";
import { rememberName, savedName } from "../ui/playerName";
import { QrCode } from "../ui/QrCode";
import { TextField } from "../ui/TextField";

/** Plays with people in the same room. One phone runs the game, and the others connect to it without internet. */
export default function Near() {
  const [game, setGame] = useState(currentGame);
  return game ? <Table game={game} onEnd={() => setGame(null)} /> : <Entrance onGame={setGame} />;
}

function Table({ game: { session, table }, onEnd }: { game: NearGame; onEnd: () => void }) {
  const navigate = useNavigate();
  const [letting, setLetting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useWakeLock();
  const goHome = () => {
    leave();
    void navigate("/");
  };
  const scanAgain = () => {
    hangUp();
    onEnd();
  };
  return (
    <>
      <OnlineTable
        session={session}
        onInvite={table && (() => setLetting(true))}
        onLeave={table ? () => setLeaving(true) : goHome}
        wayOut={
          <Button variant="primary" className="min-h-14 text-2xl" onClick={scanAgain}>
            <Icon name="qr" />
            Scan the host's code
          </Button>
        }
      />
      {table && letting && <Door table={table} onClose={() => setLetting(false)} />}
      {leaving && (
        <Dialog title="Close the table?" onClose={() => setLeaving(false)}>
          <p className="text-xl leading-tight">The game runs on this phone, so it ends for everybody.</p>
          <Button variant="danger" className="mt-4 w-full" onClick={goHome}>
            Close the table
          </Button>
        </Dialog>
      )}
    </>
  );
}

function Entrance({ onGame }: { onGame: (game: NearGame) => void }) {
  const { hash } = useLocation();
  const [scanned, setScanned] = useState(() => readLink(hash));
  const [scanning, setScanning] = useState(false);
  const [name, setName] = useState(savedName);
  const [ready, setReady] = useState(false);
  const nameless = name.trim() === "";
  const invited = scanned?.kind === "offer" ? scanned : null;

  if (invited && ready) {
    return (
      <Reply
        offer={invited}
        onLine={(line) => {
          // A reload must not answer an invitation that is used up.
          window.history.replaceState(window.history.state, "", "/near");
          onGame(join(invited.code, name.trim(), line));
        }}
        onAgain={() => {
          setScanned(null);
          setScanning(true);
        }}
      />
    );
  }

  const comeIn = () => {
    rememberName(name.trim());
    setReady(true);
  };
  return (
    <main className="mx-auto grid max-w-3xl content-start gap-6 px-4 py-6">
      <PageHeader title="Play without internet" />
      {scanned?.kind === "answer" ? (
        <p role="alert" className="bg-slate rounded-md border-2 border-black p-4 text-xl leading-tight">
          Almost. Scan this code from inside the game: on the host's phone, go back to the table and tap "Let somebody
          in".
        </p>
      ) : (
        <p className="max-w-prose text-xl">
          For people in the same room. One phone runs the game, and the others connect to it over the same Wi-Fi or
          hotspot.
        </p>
      )}
      <TextField
        label="Your name"
        className="max-w-sm text-xl"
        value={name}
        maxLength={NAME_LENGTH}
        autoComplete="nickname"
        onChange={(event) => setName(event.target.value)}
      />
      {invited ? (
        <Button variant="primary" className="min-h-14 max-w-sm text-2xl" disabled={nameless} onClick={comeIn}>
          <Icon name="door" />
          Join table {invited.code}
        </Button>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Choice
            title="Host"
            text="The game runs on this phone. Keep it on and this page open."
            action={hasKeptTable() ? "Back to your table" : "Open a table"}
            disabled={nameless}
            onClick={() => {
              rememberName(name.trim());
              onGame(host(name.trim()));
            }}
          />
          <Choice
            title="Join"
            text="Scan the code on the host's screen."
            action="Scan"
            disabled={nameless}
            onClick={() => setScanning(true)}
          />
        </div>
      )}
      <Packed />
      {scanning && (
        <Dialog title="Scan the host's code" onClose={() => setScanning(false)}>
          <Scanner
            onText={(text) => {
              const signal = readLink(text);
              if (signal?.kind !== "offer") return;
              setScanned(signal);
              setScanning(false);
              comeIn();
            }}
          />
        </Dialog>
      )}
    </main>
  );
}

interface ChoiceProps {
  title: string;
  text: string;
  action: string;
  disabled: boolean;
  onClick: () => void;
}

const Choice = ({ title, text, action, disabled, onClick }: ChoiceProps) => (
  <section className="animate-slide bg-slate shadow-ink grid content-between gap-4 rounded-lg border-2 border-black p-5">
    <div>
      <h2 className="text-3xl font-bold">{title}</h2>
      <p className="text-bone/75 leading-tight">{text}</p>
    </div>
    <Button variant="primary" className="min-h-14 text-2xl" disabled={disabled} onClick={onClick}>
      <Icon name={title === "Host" ? "door" : "qr"} />
      {action}
    </Button>
  </section>
);

/** Whether this phone has the whole game, so nobody finds out on the road that it does not. */
function Packed() {
  const kept = useKept();
  useEffect(keepEverything, []);
  if (!kept) return null;
  const done = kept.have === kept.of;
  return (
    <section className="bg-ink rounded-md border-2 border-black p-4 text-lg leading-tight">
      <p className="flex items-center gap-2 font-semibold">
        <Icon name={done ? "check" : "download"} className={`size-6 shrink-0 ${done ? "text-gate" : ""}`} />
        {done
          ? "This phone is ready to play without internet"
          : `Getting the game ready: ${kept.have} of ${kept.of} files`}
      </p>
      <p className="text-bone/75 mt-1">
        Everybody has to open this page once with internet, until it says ready. Do it on the day you play.
      </p>
    </section>
  );
}

interface ReplyProps {
  offer: Signal;
  onLine: (line: NearLine) => void;
  onAgain: () => void;
}

/** The guest's half of the handshake. */
function Reply({ offer, onLine, onAgain }: ReplyProps) {
  const [link, setLink] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const connected = useEffectEvent(onLine);
  useEffect(() => {
    let gone = false;
    let drop: (() => void) | undefined;
    const meet = async () => {
      const reply = await answer(offer);
      if (gone) return reply.drop();
      drop = reply.drop;
      setLink(toLink(reply.signal));
      const line = await reply.line;
      if (!gone) connected(line);
    };
    meet().catch(() => setFailed(true));
    return () => {
      gone = true;
      drop?.();
    };
  }, [offer]);
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-5 text-center">
      <h1 className="text-3xl leading-tight font-bold">
        {failed ? "This browser cannot connect phones directly." : "Show this to the host"}
      </h1>
      {link && <QrCode text={link} className="w-full rounded-md" />}
      <p className="text-xl leading-tight">
        {failed ? "Try Chrome or Safari." : "They hold their phone over it, and you are in."}
      </p>
      <Button className="justify-self-center" onClick={onAgain}>
        Start again
      </Button>
    </main>
  );
}
