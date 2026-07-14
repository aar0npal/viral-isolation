import type { ReactNode } from "react";
import { Link } from "react-router";
import { Icon } from "./Icon";
import { useTitle } from "./useTitle";

/** The way back, the page's title, and room for a few buttons. */
export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  useTitle(title);
  return (
    <header className="flex flex-wrap items-center gap-x-2 gap-y-3">
      <Link
        to="/"
        aria-label="Main menu"
        className="hover:bg-slate -ml-3 grid size-12 shrink-0 place-items-center rounded-md transition-colors"
      >
        <Icon name="back" />
      </Link>
      <h1 className="font-title mr-auto text-4xl leading-none text-white sm:text-5xl">{title}</h1>
      {children}
    </header>
  );
}
