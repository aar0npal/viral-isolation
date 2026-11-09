import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { clickSounds } from "./audio/clicks";
import "./index.css";
import { loadPagesEarly } from "./pages/pages";
import { workOffline } from "./offline";
import { listenToGamepads } from "./ui/gamepad";
import { catchInstallOffer } from "./ui/install";
import { applySettings } from "./ui/settings";

const root = document.getElementById("root");
if (!root) throw new Error("index.html is missing #root");

catchInstallOffer();
clickSounds();
listenToGamepads();
applySettings();
workOffline();
loadPagesEarly();

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
