import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router";
import Home from "./pages/Home";

// Home loads at once. Each other page, including the 3D engine, waits until it is needed.
const NewGame = lazy(() => import("./pages/NewGame"));
const Play = lazy(() => import("./pages/Play"));
const Companion = lazy(() => import("./pages/Companion"));
const Rules = lazy(() => import("./pages/Rules"));
const NotFound = lazy(() => import("./pages/NotFound"));

export function App() {
  return (
    <Suspense fallback={<p className="grid h-dvh place-items-center text-2xl">Loading…</p>}>
      <Routes>
        <Route index element={<Home />} />
        <Route path="new" element={<NewGame />} />
        <Route path="play" element={<Play />} />
        <Route path="companion" element={<Companion />} />
        <Route path="rules" element={<Rules />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
