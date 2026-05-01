import { Link } from "react-router";
import { announce, sfx } from "../audio/audio";
import type { CompanionAction, CompanionGame } from "../companion/companion";
import { startCompanion } from "../companion/companion";
import { HoldButton } from "../companion/HoldButton";
import { SetupForm } from "../companion/SetupForm";
import { useCompanion } from "../companion/storage";
import { Results, Tracker } from "../companion/Tracker";
import type { EventId } from "../engine";
import { EVENT_INFO } from "../engine";
import { isSoundName } from "../audio/sfx";
import { Button, buttonClass } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";

const ACTION_SOUND = {
  "end-turn": "turn",
  search: "door",
  infect: "bite",
  kill: "kill",
  escape: "gate",
  cure: "cure",
  learn: "skill",
  draw: null,
} as const;

function playFor(action: CompanionAction, next: CompanionGame) {
  const sound = ACTION_SOUND[action.type];
  if (sound) sfx.play(sound);
  if (next.winner) sfx.play(next.winner === "survivors" ? "win" : "lose");
  if (next.result?.kind === "event") {
    const name = EVENT_INFO[next.result.event as EventId].sfx;
    if (isSoundName(name)) sfx.play(name);
  }
  if (next.result?.kind === "announce") {
    sfx.play("alarm");
    const places = next.survivors.map((s) => `${s.name}, house ${s.keycardHouse}`).join(". ");
    announce(`Attention. Keycard locations. ${places}. I repeat. ${places}.`);
  }
}

/** For people playing with the physical board, cards and dice. */
export default function Companion() {
  const { game, canUndo, act, undo, setGame } = useCompanion();

  const actWithSound = (action: CompanionAction) => {
    const next = act(action);
    if (next && next !== game) playFor(action, next);
  };

  return (
    <main className="animate-page mx-auto grid max-w-4xl gap-5 px-4 py-6">
      <PageHeader title="Table companion">
        {game && (
          <div className="flex gap-2">
            <Button onClick={undo} disabled={!canUndo}>
              Undo
            </Button>
            <HoldButton onConfirm={() => setGame(null)}>New game</HoldButton>
          </div>
        )}
      </PageHeader>
      {!game && (
        <>
          <Link to="/print" className={buttonClass("ghost", "justify-self-start")}>
            <Icon name="print" />
            Print lost cards and pieces
          </Link>
          <p className="max-w-prose">
            Playing with the real board? This keeps the secrets: turn order, keycards, house stock, skill points and
            random events. Hold a button to confirm it.
          </p>
          <SetupForm
            onStart={(players, viralName) =>
              setGame(startCompanion(players, viralName, crypto.getRandomValues(new Int32Array(1))[0]!))
            }
          />
        </>
      )}
      {game && (game.winner ? <Results game={game} /> : <Tracker game={game} act={actWithSound} />)}
    </main>
  );
}
