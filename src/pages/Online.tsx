import type { SubmitEvent } from "react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { createRoom, heldRoom } from "../session/rooms";
import { OpenTables } from "../setup/OpenTables";
import { CODE_LENGTH, NAME_LENGTH, ROOM_CODE } from "../session/protocol";
import { Button, buttonClass } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";
import { rememberName, savedName } from "../ui/playerName";
import { TextField } from "../ui/TextField";

/** Opens a room, or finds a friend's. */
export default function Online() {
  const navigate = useNavigate();
  const [name, setName] = useState(savedName);
  const [held] = useState(heldRoom);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameless = name.trim() === "";

  const enter = (room: string) => {
    rememberName(name.trim());
    void navigate(`/room/${room}`);
  };

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      enter(await createRoom());
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  };

  const join = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (ROOM_CODE.test(code)) enter(code);
    else setError(`A room code has ${CODE_LENGTH} letters and numbers.`);
  };

  return (
    <main className="mx-auto grid max-w-3xl content-start gap-6 px-4 py-6">
      <PageHeader title="Play together" />
      <p className="max-w-prose text-xl">
        One of you opens a room and sends the code around. Everybody plays on their own screen, and bots take the empty
        seats.
      </p>
      {held && (
        <Link to={`/room/${held}`} className={buttonClass("primary", "animate-slide min-h-14 text-2xl")}>
          <Icon name="undo" />
          Back to room {held}
        </Link>
      )}
      <TextField
        label="Your name"
        className="max-w-sm text-xl"
        value={name}
        maxLength={NAME_LENGTH}
        autoComplete="nickname"
        onChange={(event) => setName(event.target.value)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="animate-slide bg-slate shadow-ink grid content-between gap-4 rounded-lg border-2 border-black p-5">
          <div>
            <h2 className="text-3xl font-bold">Open a room</h2>
            <p className="text-bone/75">You choose the rules and say when to start.</p>
          </div>
          <Button
            variant="primary"
            className="min-h-14 text-2xl"
            disabled={nameless || busy}
            onClick={() => void create()}
          >
            <Icon name="door" />
            {busy ? "Opening the room…" : "Open a room"}
          </Button>
        </section>
        <form
          onSubmit={join}
          className="animate-slide bg-moss shadow-ink grid content-between gap-4 rounded-lg border-2 border-black p-5 [animation-delay:70ms]"
        >
          <TextField
            label="Join a friend"
            className="gap-2 text-3xl"
            inputClass="text-center text-4xl! font-bold tracking-[0.3em] uppercase"
            value={code}
            maxLength={CODE_LENGTH}
            placeholder="CODE"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
          />
          <Button type="submit" className="min-h-14 text-2xl" disabled={nameless || code.length < CODE_LENGTH}>
            <Icon name="people" />
            Join the room
          </Button>
        </form>
      </div>
      <Link
        to="/near"
        className={`animate-slide bg-slate shadow-ink hover:bg-[#3a3648] flex items-center gap-4 rounded-lg border-2 border-black p-5 [animation-delay:140ms] ${navigator.onLine ? "" : "order-first"}`}
      >
        <Icon name="offline" className="text-gate size-8 shrink-0" />
        <span className="grow leading-tight">
          <strong className="block text-2xl">Play without internet</strong>
          <span className="text-bone/75">In the same room. One phone runs the game for the others.</span>
        </span>
        <Icon name="chevron" />
      </Link>
      <OpenTables onJoin={nameless ? null : enter} />
      <p role="alert" className="min-h-7 text-xl text-[#ff8a86]">
        {error}
      </p>
    </main>
  );
}
