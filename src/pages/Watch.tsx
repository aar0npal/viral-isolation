import { useLocation } from "react-router";
import { unpackGame } from "../session/link";
import { BrokenLink } from "../ui/BrokenLink";
import { Loading } from "../ui/Loading";
import { useUnpacked } from "../session/useUnpacked";
import { ReplayScreen } from "./Replay";

/** Plays a game that somebody sent. The whole game is in the part of the link after the #, which never reaches a server. */
export default function Watch() {
  const packed = useLocation().hash.slice(1);
  const game = useUnpacked(packed, unpackGame);
  if (game === "loading") return <Loading label="Opening the replay" />;
  if (game) return <ReplayScreen key={packed} game={game} leaveTo="/" />;
  return <BrokenLink />;
}
