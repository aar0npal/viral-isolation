import { Link, useLocation } from "react-router";
import { buttonClass } from "../ui/Button";
import { Icon } from "../ui/Icon";

/** A fallen tree blocks the road, as it does on the board. */
export default function NotFound() {
  const { pathname } = useLocation();
  return (
    <main className="relative isolate grid h-dvh place-items-center overflow-hidden p-5 text-center">
      <img
        src="/board-small.webp"
        alt=""
        className="animate-fade absolute inset-0 -z-10 size-full scale-250 object-cover object-[80%_75%] opacity-25"
      />
      <div className="grid justify-items-center gap-4">
        <img src="/tokens/tree.webp" alt="" className="animate-tumble size-44 short:size-28" />
        <h1 className="animate-stamp font-title text-5xl leading-none text-white sm:text-7xl">Dead end</h1>
        <p className="max-w-sm text-xl">
          A fallen tree blocks the road to <span className="font-bold break-all">{pathname}</span>.
        </p>
        <Link to="/" className={buttonClass("primary", "min-h-14 px-6 text-2xl")}>
          <Icon name="back" />
          Turn back
        </Link>
      </div>
    </main>
  );
}
