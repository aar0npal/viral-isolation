import { Link } from "react-router";
import { buttonClass } from "../ui/Button";

const CAST = [1, 5, 7, 3, 8, 4, 6, 2];

export default function Home() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden">
      <img
        src="/board.webp"
        alt=""
        className="absolute inset-0 -z-20 size-full scale-125 object-cover object-[50%_35%] opacity-55"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#0b0a0f] via-[#0b0a0f]/70 to-[#0b0a0f]/20" />

      <div className="mx-auto flex w-full max-w-5xl grow flex-col justify-end gap-6 px-5 pt-24 pb-10">
        <div>
          <img src="/viral-isolation.svg" alt="" className="mb-3 h-16" />
          <h1 className="font-title text-6xl leading-[0.95] text-white drop-shadow-[0_4px_0_#000] sm:text-8xl">
            Viral Isolation
          </h1>
          <p className="mt-3 max-w-xl text-2xl">
            Up to four survivors look for a keycard and the way out. One Viral hunts them and mutates as it feeds.
          </p>
        </div>

        <nav aria-label="Main menu" className="flex flex-wrap gap-3">
          <Link to="/new" className={buttonClass("primary", "min-h-14 px-7 text-2xl hover:bg-[#d92229]")}>
            Play now
          </Link>
          <Link to="/companion" className={buttonClass("ghost", "min-h-14 px-6 text-2xl hover:bg-[#3a3648]")}>
            I have the board
          </Link>
          <Link to="/rules" className={buttonClass("ghost", "min-h-14 px-6 text-2xl hover:bg-[#3a3648]")}>
            Rules
          </Link>
        </nav>

        <ul aria-hidden className="flex -space-x-3">
          {CAST.map((look) => (
            <li key={look}>
              <img src={`/pieces/survivor-${look}.webp`} alt="" className="size-14 sm:size-20" />
            </li>
          ))}
          <li>
            <img src="/pieces/viral-2.webp" alt="" className="size-14 sm:size-20" />
          </li>
        </ul>
      </div>
    </main>
  );
}
