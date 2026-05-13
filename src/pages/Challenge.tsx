import { useLocation, useNavigate } from "react-router";
import type { Challenge as ChallengeInfo } from "../session/link";
import { unpackChallenge } from "../session/link";
import type { Setup } from "../session/save";
import { useUnpacked } from "../session/useUnpacked";
import { BrokenLink } from "../ui/BrokenLink";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { Loading } from "../ui/Loading";
import { PageHeader } from "../ui/PageHeader";
import { portraitSrc } from "../ui/Portrait";

/** A friend's village with a result to beat. Like replays, it lives in the link and nowhere else. */
export default function Challenge() {
  const packed = useLocation().hash.slice(1);
  const challenge = useUnpacked(packed, unpackChallenge);
  if (challenge === "loading") return <Loading label="Opening the challenge" />;
  return challenge ? <Invitation challenge={challenge} /> : <BrokenLink />;
}

function Invitation({ challenge }: { challenge: ChallengeInfo }) {
  const navigate = useNavigate();
  const { from, won, rounds, seats, seed, level, rules } = challenge;
  const me = seats.find((seat) => !seat.bot);
  const hunting = me?.role === "viral";
  const result = hunting ? (won ? "overran the village" : "let them get away") : won ? "escaped" : "never got out";
  return (
    <main className="animate-page mx-auto grid max-w-2xl content-start gap-6 px-4 py-6">
      <PageHeader title="Challenge" />
      <section className="bg-night shadow-ink grid justify-items-center gap-5 rounded-lg border-2 border-black p-6 text-center">
        <ul className="flex flex-wrap justify-center gap-2">
          {seats.map((seat, i) => (
            <li key={seat.id} className="animate-deal" style={{ animationDelay: `${i * 90}ms` }}>
              <img
                src={portraitSrc(seat.role, seat.look)}
                alt={seat.name}
                className={seat === me ? "size-24 sm:size-32" : "size-16 opacity-80 sm:size-24"}
              />
            </li>
          ))}
        </ul>
        <h2 className="text-3xl leading-tight font-bold">
          {from} {result} in {rounds} {rounds === 1 ? "round" : "rounds"}. Can you do better?
        </h2>
        <p className="max-w-prose text-xl">
          You get the same village, cards and dice{me && `, and play ${hunting ? "the Viral" : me.name}`}.
          {rules?.dark && " It is dark, so the Viral only shows itself up close."}
          {rules?.known && " Everybody knows where the keycards are."}
          {rules?.calm && " Nothing happens on purple nodes."}
        </p>
        <Button
          variant="primary"
          className="min-h-14 px-8 text-2xl"
          onClick={() => void navigate("/play", { state: { seats, seed, level, rules } satisfies Setup })}
        >
          <Icon name="play" />
          Play
        </Button>
      </section>
    </main>
  );
}
