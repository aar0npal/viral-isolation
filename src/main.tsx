import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { clickSounds } from "./audio/clicks";
import "./index.css";
import { applyTextSize } from "./ui/settings";

const root = document.getElementById("root");
if (!root) throw new Error("index.html is missing #root");

clickSounds();
applyTextSize();

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
