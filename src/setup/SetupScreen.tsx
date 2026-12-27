import type { ReactNode } from "react";
import { Segmented } from "../ui/Segmented";

export type SetupTab = "players" | "looks" | "game";

interface SetupScreenProps {
  /** The stage. It stays in sight whatever they change. */
  crew: ReactNode;
  tab: SetupTab;
  onTab: (tab: SetupTab) => void;
  /** The way on, always within reach. */
  footer: ReactNode;
  children: ReactNode;
}

/** One screen to get ready on: only the open tab scrolls, never the page. */
export const SetupScreen = ({ crew, tab, onTab, footer, children }: SetupScreenProps) => (
  <main className="relative grid h-dvh grid-rows-[minmax(0,2fr)_minmax(0,3fr)] overflow-hidden wide:grid-cols-[1fr_30rem] wide:grid-rows-1 short:grid-cols-2 short:grid-rows-1">
    {crew}
    <div className="bg-night flex min-h-0 flex-col border-t-2 border-black wide:border-t-0 short:border-t-0">
      <div className="p-3 pb-0 sm:px-5 wide:pt-5">
        <Segmented
          label="Get ready"
          value={tab}
          options={[
            { value: "players", label: "Players", icon: "people" },
            { value: "looks", label: "Looks", icon: "hat" },
            { value: "game", label: "Game", icon: "board" },
          ]}
          onChange={onTab}
        />
      </div>
      {/* Positioned, or the hidden inputs in here make the whole page scroll. */}
      <div
        key={tab}
        className="animate-rise relative grid min-h-0 grow content-start gap-4 overflow-y-auto p-3 sm:px-5"
      >
        {children}
      </div>
      <div className="grid gap-2 border-t-2 border-black p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
        {footer}
      </div>
    </div>
  </main>
);
