import { useEffect, useRef, useState } from "react";
import { MAPS } from "../board/board";
import { MAX_SURVIVORS, MIN_SURVIVORS } from "../engine";
import { useSnapshot } from "../hud/useSession";
import { sfx } from "../audio/audio";
import { describeLook } from "../session/characters";
import type { OnlineSession } from "../session/online";
import type { LobbySeat, LobbyState } from "../session/protocol";
import { Button } from "../ui/Button";
import { Check } from "../ui/Check";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { portraitSrc } from "../ui/Portrait";
import { QrCode } from "../ui/QrCode";
import { Segmented } from "../ui/Segmented";
import { share } from "../ui/share";
import { VillageLooks } from "../ui/VillageLooks";
import { VILLAGES } from "../session/villages";
import { useTitle } from "../ui/useTitle";
import { Crew } from "./Crew";
import { MapChoice } from "./MapChoice";
import type { SetupTab } from "./SetupScreen";
import { SetupScreen } from "./SetupScreen";
import { BotLevels, HouseRulesForm, TimeLimits, rulesInForce } from "./TableRules";
import { Wardrobe } from "./Wardrobe";

interface LobbyProps {
  session: OnlineSession;
  lobby: LobbyState;
  me: string;
  /** Set for a table without a server: how the host lets others in, or null for guests. */
  onInvite?: (() => void) | null | undefined;
  onLeave: () => void;
}

/** What still stands between this table and a game. */
function missing({ seats }: LobbyState): string | null {
  if (!seats.some((seat) => seat.role === "viral")) return "Somebody has to be the Viral. Add a bot or switch sides.";
  if (seats.length <= MIN_SURVIVORS) return `You need ${MIN_SURVIVORS} survivors. Add a bot or invite a friend.`;
  return null;
}

/** Everybody dresses up and picks a side. The host sets the rules and starts. */
export function Lobby({ session, lobby, me, onInvite, onLeave }: LobbyProps) {
  useTitle(`Room ${lobby.code}`);
  const { notice } = useSnapshot(session);
  const [tab, setTab] = useState<SetupTab>("players");
  const seat = lobby.seats.find((other) => other.id === me);
  const isHost = lobby.host === me;
  const problem = missing(lobby);
  const people = lobby.seats.filter((other) => !other.bot).length;
  useDoorbell(people);
  if (!seat) return null;

  const trouble = notice?.text ?? (isHost ? problem : null);
  return (
    <SetupScreen
      tab={tab}
      onTab={setTab}
      crew={
        <Crew
          title={onInvite === undefined ? `Room ${lobby.code}` : "Your table"}
          seats={lobby.seats}
          chosen={me}
          close={tab === "looks"}
          map={lobby.rules.map ?? "village"}
          onTap={(id) => id === me && setTab("looks")}
          onLook={(look) => session.pick({ look })}
          onAdd={
            isHost && lobby.seats.length <= MAX_SURVIVORS ? { label: "Add a bot", run: () => session.addBot() } : null
          }
        >
          <Button className="absolute top-2 left-2" onClick={onLeave}>
            <Icon name="back" />
            Leave
          </Button>
        </Crew>
      }
      footer={
        <>
          <output className="text-bone/80 leading-tight empty:hidden">{trouble}</output>
          {isHost ? (
            <Button
              variant="primary"
              className="min-h-14 text-2xl"
              disabled={problem !== null}
              onClick={() => session.start()}
            >
              <Icon name="play" />
              Start game
            </Button>
          ) : (
            <p className="grid min-h-14 place-items-center text-xl font-semibold">Waiting for the host to start…</p>
          )}
        </>
      }
    >
      {tab === "players" && (
        <>
          {onInvite === undefined ? <Invitation code={lobby.code} /> : <Doorstep onInvite={onInvite} />}
          <ul className="grid gap-1.5" aria-label="Players">
            {lobby.seats.map((other) => (
              <SeatRow
                key={other.id}
                seat={other}
                mine={other.id === me}
                host={other.id === lobby.host}
                onRemove={isHost && other.id !== me ? () => session.remove(other.id) : null}
              />
            ))}
          </ul>
          <Segmented
            label="Your side"
            titled
            value={seat.role}
            options={[
              { value: "survivor", label: "Survivor", icon: "person" },
              { value: "viral", label: "The Viral", icon: "dna" },
            ]}
            onChange={(role) => session.pick({ role })}
          />
        </>
      )}
      {tab === "looks" && (
        <Wardrobe
          seat={seat}
          onLook={(look) => session.pick({ look })}
          onHat={(hat) => session.pick({ hat: hat ?? null })}
        />
      )}
      {tab === "game" &&
        (isHost ? (
          <>
            <MapChoice
              map={lobby.rules.map ?? "village"}
              onChange={(map) => session.setTable({ rules: { ...lobby.rules, map } })}
            />
            {people < lobby.seats.length && (
              <BotLevels level={lobby.level} onChange={(level) => session.setTable({ level })} />
            )}
            {people > 1 && <TimeLimits limit={lobby.limit} onChange={(limit) => session.setTable({ limit })} />}
            <VillageLooks look={lobby.village} onChange={(village) => session.setTable({ village })} />
            {onInvite === undefined && (
              <Check label="Anybody may join" value={lobby.open} onChange={(open) => session.setTable({ open })} />
            )}
            <HouseRulesForm rules={lobby.rules} onChange={(rules) => session.setTable({ rules })} />
          </>
        ) : (
          <TableRules lobby={lobby} />
        ))}
    </SetupScreen>
  );
}

/** Rings when somebody comes in. */
function useDoorbell(people: number) {
  const before = useRef(people);
  useEffect(() => {
    if (people > before.current) sfx.play("card");
    before.current = people;
  }, [people]);
}

function Invitation({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [scanning, setScanning] = useState(false);
  const invite = async () => setCopied(await share("Come and play Viral Isolation with me.", window.location.href));
  return (
    <div className="flex items-center justify-between gap-3">
      <p>
        <span className="text-bone/75 block leading-none">Room code</span>
        <strong className="text-gate block text-5xl leading-none tracking-[0.12em]">{code}</strong>
      </p>
      <div className="flex gap-2">
        <Button className="px-3" aria-label="Show a code to scan" onClick={() => setScanning(true)}>
          <Icon name="qr" />
        </Button>
        <Button onClick={() => void invite()}>
          <Icon name={copied ? "check" : "share"} />
          {copied ? "Link copied" : "Invite"}
        </Button>
      </div>
      {scanning && (
        <Dialog title={`Room ${code}`} onClose={() => setScanning(false)}>
          <QrCode text={window.location.href} className="mx-auto w-full max-w-80 rounded-md" />
          <p className="mt-3 text-center text-xl">Point a phone camera at this to join.</p>
        </Dialog>
      )}
    </div>
  );
}

/** At a table without a server, everybody comes in past the host. */
const Doorstep = ({ onInvite }: { onInvite: (() => void) | null }) =>
  onInvite ? (
    <Button variant="primary" className="min-h-14 text-2xl" onClick={onInvite}>
      <Icon name="qr" />
      Let somebody in
    </Button>
  ) : (
    <p className="text-bone/75 text-lg leading-tight">Keep this page open. The host's phone runs the game.</p>
  );

interface SeatRowProps {
  seat: LobbySeat;
  mine: boolean;
  host: boolean;
  onRemove: (() => void) | null;
}

function SeatRow({ seat, mine, host, onRemove }: SeatRowProps) {
  const status = seat.bot ? "Bot" : !seat.connected ? "Lost the line" : host ? "Host" : "Ready";
  return (
    <li
      className={`animate-slide flex items-center gap-3 rounded-md border-2 px-2 py-1 ${mine ? "border-gate" : "border-black"} ${seat.role === "viral" ? "bg-moss" : "bg-slate"} ${seat.connected ? "" : "opacity-60"}`}
    >
      <img key={seat.look} src={portraitSrc(seat.role, seat.look)} alt="" className="animate-stamp size-11" />
      <p className="min-w-0 grow leading-tight">
        <strong className="block truncate text-xl leading-tight">
          {seat.name}
          {mine && <span className="text-bone/70 font-medium"> (you)</span>}
        </strong>
        <span className="text-bone/75 text-base">{describeLook(seat.role, seat.look).title}</span>
      </p>
      {seat.wins > 0 && (
        <span className="bg-gate rounded-full border-2 border-black px-2.5 text-base font-bold whitespace-nowrap text-black">
          {seat.wins} {seat.wins === 1 ? "win" : "wins"}
        </span>
      )}
      <span className="text-bone/75 text-base">{status}</span>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${seat.name}`}
          onClick={onRemove}
          className="hover:bg-ink grid size-11 place-items-center rounded-md"
        >
          <Icon name="close" className="size-5" />
        </button>
      )}
    </li>
  );
}

/** For guests: what the host has chosen. */
const TableRules = ({ lobby }: { lobby: LobbyState }) => (
  <div className="bg-ink rounded-md border-2 border-black p-3 text-lg leading-tight">
    <h2 className="text-xl font-semibold">The host has chosen</h2>
    <ul className="mt-2 grid gap-1.5">
      <li>Map: {MAPS[lobby.rules.map ?? "village"].name}</li>
      {lobby.village !== "plain" && <li>Decorations: {VILLAGES[lobby.village]}</li>}
      {rulesInForce({ ...lobby.rules, map: "village" }).map((rule) => (
        <li key={rule}>{rule}</li>
      ))}
    </ul>
  </div>
);
