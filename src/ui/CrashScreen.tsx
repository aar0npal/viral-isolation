import type { ReactNode } from "react";
import { Component } from "react";
import { Button } from "./Button";

/** Catches errors while drawing. React still needs a class for this. Games are saved after every move, so a reload loses nothing. */
export class CrashScreen extends Component<{ children: ReactNode }, { crashed: boolean }> {
  override state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  override render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <main className="grid h-dvh place-items-center p-6 text-center">
        <div className="grid max-w-md justify-items-center gap-4">
          <img src="/tokens/tree.webp" alt="" className="size-28" />
          <h1 className="text-4xl font-bold">Something fell on the table.</h1>
          <p className="text-bone/80 text-xl">The game ran into an error. Your last move is saved.</p>
          <div className="flex gap-3">
            <Button variant="primary" onClick={() => location.reload()}>
              Pick up where we were
            </Button>
            <Button onClick={() => location.assign("/")}>Main menu</Button>
          </div>
        </div>
      </main>
    );
  }
}
