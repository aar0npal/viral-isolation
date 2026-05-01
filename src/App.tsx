import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router";
import Home from "./pages/Home";
import { CrashScreen } from "./ui/CrashScreen";
import { Loading } from "./ui/Loading";

// Home loads at once. Each other page, including the 3D engine, waits until it is needed.
const NewGame = lazy(() => import("./pages/NewGame"));
const Play = lazy(() => import("./pages/Play"));
const Companion = lazy(() => import("./pages/Companion"));
const Daily = lazy(() => import("./pages/Daily"));
const Games = lazy(() => import("./pages/Games"));
const Replay = lazy(() => import("./pages/Replay"));
const Watch = lazy(() => import("./pages/Watch"));
const Challenge = lazy(() => import("./pages/Challenge"));
const Print = lazy(() => import("./pages/Print"));
const Rules = lazy(() => import("./pages/Rules"));
const NotFound = lazy(() => import("./pages/NotFound"));

export function App() {
  return (
    <CrashScreen>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route index element={<Home />} />
          <Route path="new" element={<NewGame />} />
          <Route path="play" element={<Play />} />
          <Route path="daily" element={<Daily />} />
          <Route path="games" element={<Games />} />
          <Route path="watch" element={<Watch />} />
          <Route path="challenge" element={<Challenge />} />
          <Route path="replay/:id" element={<Replay />} />
          <Route path="companion" element={<Companion />} />
          <Route path="print" element={<Print />} />
          <Route path="rules" element={<Rules />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </CrashScreen>
  );
}
