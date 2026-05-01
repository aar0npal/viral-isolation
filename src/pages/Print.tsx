import type { ReactNode } from "react";
import { useState } from "react";
import type { ObstacleKind } from "../engine";
import { ITEM_IDS, ITEMS, MAX_SURVIVORS } from "../engine";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";
import { portraitSrc } from "../ui/Portrait";

const CARDS = [
  ...ITEM_IDS.flatMap((id) => Array.from({ length: ITEMS[id].count }, (_, i) => ({ key: `${id}-${i}`, card: id }))),
  ...Array.from({ length: MAX_SURVIVORS }, (_, i) => ({ key: `keycard-${i}`, card: "keycard" })),
];
/** Three rows of three fit both A4 and Letter paper. */
const PER_SHEET = 9;
const OBSTACLES: ObstacleKind[] = ["trap", "vomit", "boulder", "tree"];
const COPIES = [1, 2, 3, 4, 5, 6];
const LOOKS = [1, 2, 3, 4, 5, 6, 7, 8];

const sheets = <T,>(items: readonly T[]) =>
  Array.from({ length: Math.ceil(items.length / PER_SHEET) }, (_, i) =>
    items.slice(i * PER_SHEET, (i + 1) * PER_SHEET),
  );

const PARTS = [
  { id: "cards", label: `${CARDS.length} cards` },
  { id: "backs", label: "Card backs" },
  { id: "tokens", label: "Characters and obstacles" },
] as const;
type Part = (typeof PARTS)[number]["id"];

/** Replaces lost cards and pieces of the physical game. */
export default function Print() {
  const [chosen, setChosen] = useState<readonly Part[]>(["cards", "tokens"]);
  const toggle = (part: Part) =>
    setChosen(chosen.includes(part) ? chosen.filter((other) => other !== part) : [...chosen, part]);
  return (
    <main className="mx-auto grid max-w-4xl gap-5 px-4 py-6 print:block print:max-w-none print:p-0">
      <div className="animate-page grid gap-4 print:hidden">
        <PageHeader title="Print the pieces" />
        <p className="max-w-prose text-xl">
          Lost a card? Print the deck, cut along the lines and keep playing. Cards are 63 by 88 millimetres, so they fit
          common sleeves. Turn off page scaling in the print window.
        </p>
        <fieldset className="flex flex-wrap gap-x-6 gap-y-1">
          <legend className="sr-only">What to print</legend>
          {PARTS.map(({ id, label }) => (
            <label key={id} className="flex min-h-11 items-center gap-2.5 text-xl">
              <input
                type="checkbox"
                checked={chosen.includes(id)}
                onChange={() => toggle(id)}
                className="accent-blood size-5"
              />
              {label}
            </label>
          ))}
        </fieldset>
        <Button
          variant="primary"
          className="min-h-14 justify-self-start px-6 text-2xl"
          disabled={chosen.length === 0}
          onClick={() => window.print()}
        >
          <Icon name="print" />
          Print
        </Button>
      </div>

      {chosen.includes("cards") &&
        sheets(CARDS).map((cards) => (
          <Sheet key={cards[0]!.key}>
            {cards.map(({ key, card }) => (
              <PaperCard key={key} src={`/cards/${card}.webp`} alt={card} />
            ))}
          </Sheet>
        ))}
      {chosen.includes("backs") && (
        <Sheet>
          {Array.from({ length: PER_SHEET }, (_, i) => `back-${i}`).map((key) => (
            <PaperCard key={key} src="/cards/back.webp" alt="Card back" />
          ))}
        </Sheet>
      )}
      {chosen.includes("tokens") && (
        <Sheet className="grid-cols-[repeat(6,30mm)] gap-[2mm]">
          {LOOKS.flatMap((look) => [
            <Token key={`survivor-${look}`} src={portraitSrc("survivor", look)} alt="Survivor" />,
            <Token key={`infected-${look}`} src={portraitSrc("survivor", look, true)} alt="Infected survivor" />,
          ])}
          {[1, 2].map((look) => (
            <Token key={look} src={portraitSrc("viral", look)} alt="Viral" />
          ))}
          {OBSTACLES.flatMap((kind) =>
            COPIES.map((copy) => <Token key={`${kind}-${copy}`} src={`/tokens/${kind}.webp`} alt={kind} />),
          )}
        </Sheet>
      )}
    </main>
  );
}

/** One piece of paper. On a screen it scrolls sideways when it does not fit. */
const Sheet = ({ children, className = "grid-cols-[repeat(3,63mm)]" }: { children: ReactNode; className?: string }) => (
  <div className="overflow-x-auto rounded-md bg-white p-[5mm] print:break-after-page print:overflow-visible print:rounded-none print:p-0">
    <div className={`mx-auto grid w-fit ${className}`}>{children}</div>
  </div>
);

const PaperCard = ({ src, alt }: { src: string; alt: string }) => (
  <img
    src={src}
    alt={alt}
    className="h-[88mm] w-[63mm] max-w-none border border-dashed border-neutral-400 object-fill"
  />
);

const Token = ({ src, alt }: { src: string; alt: string }) => (
  <img src={src} alt={alt} className="size-[30mm] max-w-none rounded-full border border-dashed border-neutral-400" />
);
