import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/almendra-sc";
import "@fontsource-variable/alegreya";
import "@fontsource-variable/alegreya/wght-italic.css";
import { App } from "./app.tsx";
import "./globals.css";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element.");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
