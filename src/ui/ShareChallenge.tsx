import { useState } from "react";
import type { Challenge } from "../session/link";
import { packChallenge } from "../session/link";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { share } from "./share";

/** Dares a friend to do better in the same village. */
export function ShareChallenge({ challenge, className }: { challenge: Challenge; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      className={className}
      onClick={async () => {
        const url = `${location.origin}/challenge#${await packChallenge(challenge)}`;
        setCopied(await share("Can you do better in my village?", url));
      }}
    >
      <Icon name={copied ? "check" : "target"} />
      {copied ? "Link copied" : "Challenge a friend"}
    </Button>
  );
}
