import type { Player } from "../engine";
import { Button } from "../ui/Button";
import { Portrait } from "../ui/Portrait";
import { Prompt } from "./ActionPanel";

/** Hides the next hand until the right person holds the device. */
export function PassPrompt({ player, onTake }: { player: Player; onTake: () => void }) {
  return (
    <div className="animate-rise flex w-full items-center gap-3">
      <Portrait player={player} className="size-14" />
      <Prompt title={`Pass to ${player.name}`} text="Everybody else, look away." />
      <Button variant="primary" className="ml-auto min-h-14" onClick={onTake}>
        I am {player.name}
      </Button>
    </div>
  );
}
