import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import { hackernews } from "../../adapters/hackernews";
import { extractJob } from "../../extract";
import type { SelectedRequest } from "../../lib/messages";
import type { JobPost } from "../../lib/model";
import { JobLabel } from "../../ui/JobLabel";
import { hasSignal } from "../../ui/label";
import css from "../../ui/label.css?inline";

interface Labelled {
  job: JobPost;
  /** element added to the page; its shadow root keeps the two styles apart */
  host: HTMLElement;
  /** where React renders, inside the shadow root */
  mount: HTMLElement;
}

export default defineContentScript({
  matches: ["https://news.ycombinator.com/item*"],

  main() {
    if (!hackernews.matches(new URL(location.href), document)) return;

    const capturedAt = new Date().toISOString();
    const labelled: Labelled[] = [];
    let selected: Labelled | undefined;

    const select = (entry: Labelled) => {
      selected?.host.removeAttribute("data-selected");
      entry.host.setAttribute("data-selected", "");
      selected = entry;
    };

    for (const { element, text, ...page } of hackernews.posts(document)) {
      const job = extractJob(text, {
        ...page,
        source: hackernews.source,
        capturedAt,
      });
      if (!hasSignal(job)) continue;

      const host = document.createElement("div");
      host.dataset.jobdar = job.id;
      const style = document.createElement("style");
      style.textContent = css;
      const mount = document.createElement("div");
      host.attachShadow({ mode: "open" }).append(style, mount);

      const entry = { job, host, mount };
      // a click picks the post for the popup; so does tabbing into the label
      host.addEventListener("click", () => select(entry));
      host.addEventListener("focusin", () => select(entry));
      element.before(host);
      labelled.push(entry);
    }
    if (labelled.length === 0) return;

    // one React tree for the whole page; each label is a portal into its host
    createRoot(document.createElement("div")).render(
      labelled.map(({ job, mount }) =>
        createPortal(<JobLabel job={job} />, mount, job.id),
      ),
    );

    browser.runtime.onMessage.addListener(
      (message: SelectedRequest, _sender, sendResponse) => {
        if (message?.type !== "jobdar/selected") return;
        // nothing picked yet: the first post still on screen
        const onScreen = labelled.find(
          ({ host }) => host.getBoundingClientRect().bottom > 0,
        );
        sendResponse((selected ?? onScreen ?? labelled[0])?.job ?? null);
      },
    );
  },
});
