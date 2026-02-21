import { useState } from "react";
import { MAX_SURVIVORS, MIN_SURVIVORS } from "../engine";
import { Button } from "../ui/Button";

interface SetupFormProps {
  onStart: (names: string[], viralName: string) => void;
}

const newRow = (number: number) => ({ key: crypto.randomUUID(), name: `Survivor ${number}` });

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

  return (
    <form
      className="grid gap-4 rounded-md border-2 border-black bg-night p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!problem) onStart(names, viralName.trim());
      }}
    >
      <h2 className="text-2xl font-bold">Who is at the table?</h2>
      {rows.map((row, i) => (
        <div key={row.key} className="flex items-end gap-2">
          <NameField
            label={`Survivor ${i + 1}`}
            value={row.name}
            onChange={(name) => setRows(rows.map((other) => (other.key === row.key ? { ...other, name } : other)))}
          />
          {rows.length > MIN_SURVIVORS && (
            <Button
              aria-label={`Remove survivor ${i + 1}`}
              onClick={() => setRows(rows.filter((other) => other.key !== row.key))}
            >
              Remove
            </Button>
          )}
        </div>
      ))}
      {rows.length < MAX_SURVIVORS && (
        <Button className="justify-self-start" onClick={() => setRows([...rows, newRow(rows.length + 1)])}>
          Add survivor
        </Button>
      )}
      <NameField label="Viral" value={viralName} onChange={setViralName} />
      <output className="block min-h-6 text-[#ff8a86]">{problem}</output>
      <Button type="submit" variant="primary" disabled={problem !== null}>
        Start tracking
      </Button>
    </form>
  );
}

function NameField({ label, value, onChange }: { label: string; value: string; onChange: (name: string) => void }) {
  return (
    <label className="grid grow gap-1">
      <span className="text-[#a9b5b0]">{label}</span>
      <input
        className="min-h-11 rounded-md border-2 border-black bg-slate px-3 text-xl"
        value={value}
        maxLength={20}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
