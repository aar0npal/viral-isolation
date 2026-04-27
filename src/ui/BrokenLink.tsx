import { Link } from "react-router";
import { buttonClass } from "./Button";

export const BrokenLink = () => (
  <main className="animate-page mx-auto grid min-h-dvh max-w-md content-center justify-items-start gap-4 px-5">
    <h1 className="font-title text-5xl leading-none text-white">This link is broken</h1>
    <p className="text-xl">Part of it may be missing. Ask your friend to copy the whole link again.</p>
    <Link to="/" className={buttonClass("primary")}>
      Main menu
    </Link>
  </main>
);
