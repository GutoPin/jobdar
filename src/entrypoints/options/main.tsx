import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../ui/theme.css";
import { t } from "../../lib/strings";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) throw new Error("options root element is missing");

document.documentElement.lang = t.lang;
document.title = t.titles.profile;

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
