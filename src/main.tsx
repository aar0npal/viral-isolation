import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { clickSounds } from "./audio/clicks";
import "./index.css";
import { workOffline } from "./offline";
import { applyTextSize } from "./ui/settings";

const root = document.getElementById("root");
if (!root) throw new Error("index.html is missing #root");

clickSounds();
applyTextSize();
workOffline();

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
