import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../ui/theme.css";
import "../../ui/label.css";
import { t } from "../../lib/strings";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) throw new Error("dashboard root element is missing");

document.documentElement.lang = t.lang;
document.title = t.titles.board;

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
