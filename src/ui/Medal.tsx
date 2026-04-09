import type { MedalInfo } from "../session/medals";
import { Icon } from "./Icon";

/** A wax-seal badge. Locked medals show only their outline. */
export function Medal({ medal, earned, count = 0 }: { medal: MedalInfo; earned: boolean; count?: number }) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={`grid size-13 shrink-0 rotate-3 place-items-center rounded-full border-2 ${earned ? "border-black bg-gate text-black shadow-ink" : "border-dashed border-fog/50 text-fog/60"}`}
      >
        <Icon name={medal.icon} className="size-7" />
      </span>
      <div className={earned ? "" : "text-bone/60"}>
        <p className="text-xl leading-tight font-bold">
          {medal.name}
          {count > 1 && <span className="text-bone/75 text-lg"> ×{count}</span>}
        </p>
        <p className="leading-tight">{medal.about}</p>
      </div>
    </div>
  );
}
