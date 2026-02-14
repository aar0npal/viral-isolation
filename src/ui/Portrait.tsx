import type { Player } from "../engine";

export const portraitSrc = (role: Player["role"], look: number, infected = false) =>
  `/pieces/${role === "viral" ? "viral" : infected ? "infected" : "survivor"}-${look}.webp`;

export function Portrait({ player, className = "size-12" }: { player: Player; className?: string }) {
  const sick = player.role === "survivor" && (player.infected || player.dead);
  return <img src={portraitSrc(player.role, player.look, sick)} alt="" className={className} draggable={false} />;
}
