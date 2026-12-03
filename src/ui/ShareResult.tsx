import { useState } from "react";
import type { GameRecord } from "../session/record";
import { brag } from "../session/summary";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { share } from "./share";

/** Tells friends how a game went, round by round, without spoiling where anything was. */
export function ShareResult({ game }: { game: GameRecord[number] }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button onClick={async () => setCopied(await share(brag(game), location.origin))}>
      <Icon name={copied ? "check" : "share"} />
      {copied ? "Result copied" : "Share the result"}
    </Button>
  );
}
