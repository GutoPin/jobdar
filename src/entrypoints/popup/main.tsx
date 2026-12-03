import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../ui/theme.css";
import { t } from "../../lib/strings";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) throw new Error("popup root element is missing");

document.documentElement.lang = t.lang;

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
