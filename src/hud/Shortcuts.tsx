import { Dialog } from "../ui/Dialog";

const KEYS = [
  { keys: ["R"], text: "Roll the dice" },
  { keys: ["S"], text: "Skip your turn" },
  { keys: ["E"], text: "End your turn" },
  { keys: ["↑", "↓", "←", "→"], text: "Choose a node" },
  { keys: ["Enter"], text: "Walk to the chosen node" },
  { keys: ["1", "2", "3"], text: "Play that card" },
  { keys: ["Z"], text: "Take back a step" },
  { keys: ["M"], text: "Show the whole board" },
  { keys: ["L"], text: "Open the game log" },
  { keys: ["?"], text: "Show this list" },
];

export function Shortcuts({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Keys" onClose={onClose}>
      <dl className="grid gap-2">
        {KEYS.map(({ keys, text }) => (
          <div key={text} className="flex items-center justify-between gap-4">
            <dt className="text-xl">{text}</dt>
            <dd className="flex gap-1">
              {keys.map((key) => (
                <kbd
                  key={key}
                  className="bg-slate shadow-ink min-w-9 rounded-md border-2 border-black px-2 text-center font-sans text-lg font-semibold"
                >
                  {key}
                </kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-bone/75 mt-4">A game controller works too.</p>
    </Dialog>
  );
}
