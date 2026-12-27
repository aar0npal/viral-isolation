import type { GameView } from "../engine";
import { Icon } from "../ui/Icon";
import { chanceOfVisit, isSurvivor, scentSteps, viral, viralStepsTo } from "../engine";

interface RoundLineProps {
  view: GameView;
  /** Somebody else holds the device, so keep quiet about them. */
  secret: boolean;
  /** How many people look on. */
  audience: number;
}

/** The round, how close the Viral is, and what changes the rules right now. */
export function RoundLine({ view, secret, audience }: RoundLineProps) {
  const viewer = view.viewer ? view.players[view.viewer]! : null;
  const threat = viewer && isSurvivor(viewer) && !viewer.infected ? viralStepsTo(view, viewer.pos) : null;
  const risk = threat !== null && viewer && !view.viralHidden ? chanceOfVisit(view, viewer.pos) : 0;
  const next = scentSteps(view);
  return (
    <p className="bg-night/85 flex w-fit max-w-[calc(100vw-4.5rem)] rounded-md px-2 py-0.5 flex-wrap items-center gap-x-3 text-xl phone:text-base leading-tight font-bold sm:max-w-none">
      Round {view.round}
      {threat !== null && !secret && view.phase.kind !== "over" && (
        <span className={threat <= 7 ? "text-[#ff8a86]" : "text-bone/75"}>
          Viral {view.viralHidden && "last seen "}
          {threat} {threat === 1 ? "step" : "steps"} away
          {risk > 0 && `, ${Math.max(1, Math.round(risk * 100))}% risk`}
        </span>
      )}
      {next !== null && !secret && (
        <span className="bg-virus flex items-center gap-1 rounded-full px-2 text-black">
          <Icon name="nose" className="size-4" />
          Viral goes {next} next{viral(view).rats > 0 && ", or more"}
        </span>
      )}
      {view.rain && (
        <span className="flex items-center gap-1 rounded-full bg-[#9fd0e0] px-2 text-black">
          <Icon name="rain" className="size-4" />
          Rain: steps halved
        </span>
      )}
      {audience > 0 && (
        <span className="text-bone/75 flex items-center gap-1.5">
          <Icon name="people" className="size-5" />
          {audience} watching
        </span>
      )}
      {view.gateOpen && <span className="text-gate">Gate open</span>}
    </p>
  );
}
