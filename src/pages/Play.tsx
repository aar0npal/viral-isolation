import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import * as z from "zod";
import type { Seat } from "../engine";
import { GameScreen } from "../hud/GameScreen";
import { LocalSession } from "../session/local";

const setupSchema = z.object({
  seed: z.number(),
  seats: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      role: z.enum(["survivor", "viral"]),
      look: z.number(),
      bot: z.boolean(),
    }),
  ),
});

function LocalGame({ seats, seed }: { seats: Seat[]; seed: number }) {
  const navigate = useNavigate();
  const [session] = useState(() => new LocalSession({ seats, seed }));

  // Bots think on timers, so they start and stop with the page.
  useEffect(() => {
    session.open();
    return () => session.close();
  }, [session]);

  return (
    <GameScreen
      session={session}
      onAgain={() => void navigate("/play", { replace: true, state: { seats, seed: (seed * 31 + 7) >>> 0 } })}
      onLeave={() => void navigate("/")}
    />
  );
}

export default function Play() {
  const { state } = useLocation();
  const setup = setupSchema.safeParse(state);
  if (!setup.success) return <Navigate to="/new" replace />;
  return <LocalGame key={setup.data.seed} {...setup.data} />;
}
