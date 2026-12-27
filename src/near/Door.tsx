import { useEffect, useState } from "react";
import { sfx } from "../audio/audio";
import { Dialog } from "../ui/Dialog";
import { QrCode } from "../ui/QrCode";
import type { Invitation } from "./connect";
import { invite } from "./connect";
import { Scanner } from "./Scanner";
import { readLink, toLink } from "./signal";
import type { NearTable } from "./table";

/** Lets one more phone in: they scan this one, then this one scans them. */
export function Door({ table, onClose }: { table: NearTable; onClose: () => void }) {
  const [seeing, setSeeing] = useState(false);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** Counts up for a fresh invitation. Each one works once. */
  const [round, setRound] = useState(0);

  useEffect(() => {
    // Until the camera runs, browsers hide where this phone is, and others may not find it.
    if (!seeing) return;
    let gone = false;
    let made: Invitation | undefined;
    invite(table.code).then(
      (fresh) => {
        if (gone) return fresh.drop();
        made = fresh;
        setInvitation(fresh);
      },
      () => setProblem("This browser cannot connect phones directly. Try another one."),
    );
    return () => {
      gone = true;
      made?.drop();
      setInvitation(null);
    };
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- A new round needs a new invitation.
  }, [seeing, round, table]);

  const take = async (text: string) => {
    const signal = readLink(text);
    if (!invitation || connecting || signal?.kind !== "answer") return;
    if (signal.id !== invitation.signal.id)
      return setProblem("That code is from before. Ask them to scan yours again.");
    setProblem(null);
    setConnecting(true);
    try {
      table.admit(await invitation.accept(signal));
      sfx.play("card");
      onClose();
    } catch {
      setProblem("The two phones cannot reach each other. Join the same Wi-Fi or hotspot, then start again at 1.");
      setConnecting(false);
      setRound(round + 1);
    }
  };

  return (
    <Dialog title="Let somebody in" onClose={onClose} wide>
      <ol className="grid gap-4 text-lg leading-tight sm:grid-cols-2">
        <li className="grid content-start gap-2">
          <p>
            <strong>1.</strong> They scan this with their camera, or with "Join" in the game.
          </p>
          {invitation ? (
            <QrCode
              text={toLink(invitation.signal)}
              className={`mx-auto w-full max-w-72 rounded-md transition-opacity sm:max-w-none ${connecting ? "opacity-20" : ""}`}
            />
          ) : (
            <div className="bg-ink mx-auto aspect-square w-full max-w-72 rounded-md sm:max-w-none" />
          )}
        </li>
        <li className="grid content-start gap-2">
          <p>
            <strong>2.</strong> Then hold this phone over the code on their screen.
          </p>
          <div className="mx-auto w-full max-w-44 sm:max-w-none">
            <Scanner onStart={() => setSeeing(true)} onText={(text) => void take(text)} />
          </div>
        </li>
      </ol>
      <output className="mt-3 block min-h-6 text-lg leading-tight font-semibold">
        {connecting ? "Connecting…" : problem}
      </output>
    </Dialog>
  );
}
