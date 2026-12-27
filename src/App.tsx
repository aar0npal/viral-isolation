import { Suspense, ViewTransition } from "react";
import { Route, Routes, useLocation } from "react-router";
import Home from "./pages/Home";
import {
  Challenge,
  Changes,
  Companion,
  Daily,
  Games,
  Near,
  NewGame,
  NotFound,
  Online,
  pageOf,
  Play,
  Print,
  Replay,
  Room,
  Rules,
  Story,
  Watch,
} from "./pages/pages";
import { CrashScreen } from "./ui/CrashScreen";
import { Loading } from "./ui/Loading";
import { useArrival } from "./ui/useArrival";

/** How a page comes in. Pages with the village open like an eye. */
const ENTRANCES: Record<string, string> = { "": "page-back", play: "page-open", replay: "page-open" };

export function App() {
  const page = pageOf(useLocation().pathname);
  useArrival();
  return (
    <CrashScreen>
      <Suspense fallback={<Loading />}>
        <ViewTransition key={page} default="none" enter={ENTRANCES[page] ?? "page-in"} exit="page-out">
          <Routes>
            <Route index element={<Home />} />
            <Route path="new" element={<NewGame />} />
            <Route path="play" element={<Play />} />
            <Route path="daily" element={<Daily />} />
            <Route path="story" element={<Story />} />
            <Route path="online" element={<Online />} />
            <Route path="room/:code" element={<Room />} />
            <Route path="near" element={<Near />} />
            <Route path="games" element={<Games />} />
            <Route path="watch" element={<Watch />} />
            <Route path="challenge" element={<Challenge />} />
            <Route path="replay/:id" element={<Replay />} />
            <Route path="companion" element={<Companion />} />
            <Route path="print" element={<Print />} />
            <Route path="rules" element={<Rules />} />
            <Route path="changes" element={<Changes />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ViewTransition>
      </Suspense>
    </CrashScreen>
  );
}
