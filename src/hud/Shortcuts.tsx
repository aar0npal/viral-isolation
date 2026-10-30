import { Dialog } from "../ui/Dialog";
import { keyLabel, SHORTCUTS } from "../ui/keymap";

const ROWS = [
  ...Object.values(SHORTCUTS).map(({ name, key, also }) => ({ name, keys: also ? [key, also] : [key] })),
  { name: "Play that card", keys: ["1", "2", "3"] },
];

export function Shortcuts({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Keys" onClose={onClose}>
      <p className="text-bone/75 mb-3">While you walk, every node in reach shows its key.</p>
      <dl className="grid gap-1.5">
        {ROWS.map(({ name, keys }) => (
          <div key={name} className="flex items-center justify-between gap-4">
            <dt className="text-xl">{name}</dt>
            <dd className="flex gap-1">
              {keys.map((key) => (
                <kbd
                  key={key}
                  className="bg-slate shadow-ink min-w-9 rounded-md border-2 border-black px-2 text-center font-sans text-lg font-semibold"
                >
                  {keyLabel(key)}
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
