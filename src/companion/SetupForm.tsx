import { useState } from "react";
import { MAX_SURVIVORS, MIN_SURVIVORS } from "../engine";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { portraitSrc } from "../ui/Portrait";
import type { Guest } from "./companion";

interface SetupFormProps {
  onStart: (guests: Guest[], viralName: string) => void;
}

let rowsMade = 0;
const newRow = (number: number) => ({ key: String(rowsMade++), name: `Survivor ${number}`, look: number });
const LOOKS = 8;

export function SetupForm({ onStart }: SetupFormProps) {
  const [rows, setRows] = useState(() => [newRow(1), newRow(2)]);
  const [viralName, setViralName] = useState("Viral");

  const names = rows.map((row) => row.name.trim());
  const all = [...names, viralName.trim()].map((name) => name.toLowerCase());
  const problem = all.includes("")
    ? "Everyone needs a name."
    : new Set(all).size < all.length
      ? "Names must be different."
      : null;

  const add = () => {
    const free = Array.from({ length: LOOKS }, (_, i) => i + 1).find((look) => !rows.some((row) => row.look === look));
    setRows([...rows, { ...newRow(rows.length + 1), look: free ?? 1 }]);
  };

  /** The next piece nobody else at the table has. */
  const nextLook = (key: string) => {
    const others = new Set(rows.filter((row) => row.key !== key).map((row) => row.look));
    const next = (from: number): number => {
      const look = (from % LOOKS) + 1;
      return others.has(look) ? next(look) : look;
    };
    setRows(rows.map((row) => (row.key === key ? { ...row, look: next(row.look) } : row)));
  };

  return (
    <form
      className="grid gap-4 rounded-md border-2 border-black bg-night p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!problem)
          onStart(
            rows.map(({ look }, i) => ({ name: names[i]!, look })),
            viralName.trim(),
          );
      }}
    >
      <h2 className="text-2xl font-bold">Who is at the table?</h2>
      {rows.map((row, i) => (
        <div key={row.key} className="flex items-end gap-2">
          <button
            type="button"
            aria-label={`Change the piece of survivor ${i + 1}`}
            onClick={() => nextLook(row.key)}
            className="hover:bg-slate -mb-1 shrink-0 rounded-md transition-colors"
          >
            <img key={row.look} src={portraitSrc("survivor", row.look)} alt="" className="animate-rise size-14" />
          </button>
          <NameField
            label={`Survivor ${i + 1}`}
            value={row.name}
            onChange={(name) => setRows(rows.map((other) => (other.key === row.key ? { ...other, name } : other)))}
          />
          {rows.length > MIN_SURVIVORS && (
            <Button
              aria-label={`Remove survivor ${i + 1}`}
              className="px-3"
              onClick={() => setRows(rows.filter((other) => other.key !== row.key))}
            >
              <Icon name="close" />
            </Button>
          )}
        </div>
      ))}
      {rows.length < MAX_SURVIVORS && (
        <Button className="justify-self-start" onClick={add}>
          Add survivor
        </Button>
      )}
      <div className="flex items-end gap-2">
        <img src={portraitSrc("viral", 2)} alt="" className="-mb-1 size-14 shrink-0" />
        <NameField label="Viral" value={viralName} onChange={setViralName} />
      </div>
      <output className="block min-h-6 text-[#ff8a86]">{problem}</output>
      <Button type="submit" variant="primary" disabled={problem !== null}>
        Start tracking
      </Button>
    </form>
  );
}

function NameField({ label, value, onChange }: { label: string; value: string; onChange: (name: string) => void }) {
  return (
    <label className="grid min-w-0 grow gap-1">
      <span className="text-[#a9b5b0]">{label}</span>
      <input
        className="min-h-11 w-full rounded-md border-2 border-black bg-slate px-3 text-xl"
        value={value}
        maxLength={20}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
