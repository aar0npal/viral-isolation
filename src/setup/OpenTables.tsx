import { useEffect, useState } from "react";
import { loadTables } from "../session/online";
import type { OpenTable } from "../session/protocol";
import { Button } from "../ui/Button";

const EVERY_MS = 8000;

/** Rooms that wait for anybody. Hidden when there are none. */
export function OpenTables({ onJoin }: { onJoin: ((code: string) => void) | null }) {
  const tables = useTables();
  if (tables.length === 0) return null;
  return (
    <section aria-labelledby="open-tables" className="animate-rise grid gap-3">
      <h2 id="open-tables" className="text-3xl font-bold">
        Open tables
      </h2>
      <ul className="grid gap-2">
        {tables.map(({ code, people, seats }) => (
          <li
            key={code}
            className="bg-night flex items-center gap-4 rounded-md border-2 border-black py-2 pr-2 pl-4 text-xl"
          >
            <strong className="text-gate text-2xl tracking-[0.12em]">{code}</strong>
            <span className="grow leading-tight">
              {people === 1 ? "1 person waits" : `${people} people wait`}
              <span className="text-bone/75 block text-base">
                {seats === 1 ? "1 free seat" : `${seats} free seats`}
              </span>
            </span>
            <Button disabled={!onJoin} aria-label={`Join room ${code}`} onClick={() => onJoin?.(code)}>
              Join
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Asks again now and then, but not while the page is out of sight. */
function useTables() {
  const [tables, setTables] = useState<OpenTable[]>([]);
  useEffect(() => {
    const page = new AbortController();
    const ask = async () => {
      if (document.hidden) return;
      const found = await loadTables(page.signal);
      if (found && !page.signal.aborted) setTables(found);
    };
    void ask();
    const timer = setInterval(() => void ask(), EVERY_MS);
    return () => {
      clearInterval(timer);
      page.abort();
    };
  }, []);
  return tables;
}
