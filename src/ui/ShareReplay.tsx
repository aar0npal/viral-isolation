import { useState } from "react";
import { packGame } from "../session/link";
import type { SavedGame } from "../session/setup";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { share } from "./share";

/** Sends the whole game as a link that anybody can watch. */
export function ShareReplay({ game, className }: { game: SavedGame; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      className={className}
      onClick={async () => {
        const url = `${location.origin}/watch#${await packGame(game)}`;
        setCopied(await share("Watch my game of Viral Isolation", url));
      }}
    >
      <Icon name={copied ? "check" : "share"} />
      {copied ? "Link copied" : "Share"}
    </Button>
  );
}
