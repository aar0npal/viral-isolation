import { useRef, useState } from "react";
import { makeBackup, restoreBackup } from "../session/backup";
import { Button } from "./Button";
import { Icon } from "./Icon";

/** Moves games, medals and settings to another browser as a file. */
export function Backup() {
  const picker = useRef<HTMLInputElement>(null);
  const [failed, setFailed] = useState(false);

  const save = () => {
    const url = URL.createObjectURL(new Blob([makeBackup()], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "viral-isolation-backup.json" }).click();
    URL.revokeObjectURL(url);
  };
  const restore = async (file: File | undefined) => {
    if (!file) return;
    if (restoreBackup(await file.text())) location.reload();
    else setFailed(true);
  };

  return (
    <div className="grid justify-items-start gap-3">
      <p className="max-w-prose">
        Your games, medals and settings live only in this browser. Save them to a file to move them, or to be safe.
        Loading a file replaces what is here.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={save}>
          <Icon name="download" />
          Save to a file
        </Button>
        <Button onClick={() => picker.current?.click()}>
          <Icon name="share" />
          Load a file
        </Button>
        <input
          ref={picker}
          type="file"
          accept="application/json"
          aria-label="Backup file"
          hidden
          onChange={(event) => void restore(event.target.files?.[0])}
        />
      </div>
      <output className="text-[#ff8a86]">{failed && "That file is not a Viral Isolation backup."}</output>
    </div>
  );
}
