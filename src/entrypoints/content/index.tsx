import { useReducer } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import { ADAPTERS } from "../../adapters";
import { generic } from "../../adapters/generic";
import { hackernews } from "../../adapters/hackernews";
import type { FoundPost } from "../../adapters/types";
import { extractJob } from "../../extract";
import { missing } from "../../lib/ai";
import type { SelectedRequest } from "../../lib/messages";
import type { JobPost } from "../../lib/model";
import { sendFill } from "../../lib/send";
import { t } from "../../lib/strings";
import { scoreJob } from "../../match/score";
import { AiButton, useAi } from "../../ui/AiButton";
import { JobLabel } from "../../ui/JobLabel";
import { matchParts } from "../../ui/label";
import css from "../../ui/label.css?inline";
import { useProfile } from "../../ui/profile";
import { SaveButton, useSaved } from "../../ui/SaveButton";

/** How long a page that draws itself gets before the generic reader steps in. */
const GRACE = 3000;
/** A page that keeps taking the label out wins: it is put back this many times. */
const MAX_MOVES = 10;

interface Labelled {
  job: JobPost;
  /** what the post said when it was read */
  text: string;
  /** element added to the page; its shadow root keeps the two styles apart */
  host: HTMLElement;
  /** where React renders, inside the shadow root */
  mount: HTMLElement;
}

function Labels({ labelled, ids }: { labelled: Labelled[]; ids: string[] }) {
  const [saved, save] = useSaved(ids);
  const profile = useProfile();
  const aiOn = useAi();
  // an entry is given its filled post in place; this draws the labels again
  const [, redraw] = useReducer((count: number) => count + 1, 0);

  return labelled.map((entry) => {
    const { job, mount } = entry;
    const fill = async () => {
      // the entry is what the popup is answered from, so the post goes there
      entry.job = await sendFill(job, entry.text);
      // a post saved before asking is saved again, with what was added
      if (saved.has(job.id)) await save(entry.job);
      redraw();
    };
    return createPortal(
      <JobLabel
        job={job}
        match={
          profile
            ? matchParts(scoreJob(job, profile), profile.country)
            : undefined
        }
      >
        {/* offered once per post, and only where something is missing */}
        {aiOn && !job.fromAi && missing(job).length > 0 && (
          <AiButton onFill={fill} />
        )}
        {job.fromAi?.length === 0 && (
          <span className="asked">{t.ai.nothing}</span>
        )}
        <SaveButton saved={saved.has(job.id)} onSave={() => save(job)} />
      </JobLabel>,
      mount,
      job.id,
    );
  });
}

export default defineContentScript({
  // one per adapter: the manifest needs them written out
  matches: [
    "https://news.ycombinator.com/item*",
    "https://job-boards.greenhouse.io/*",
    "https://jobs.lever.co/*",
    "https://jobs.ashbyhq.com/*",
  ],

  main(ctx) {
    const adapter = ADAPTERS.find(({ host }) => host === location.hostname);
    if (!adapter) return;

    // one React tree for the whole page; each label is a portal into its host
    const root = createRoot(document.createElement("div"));
    let labelled: Labelled[] = [];
    let selected: Labelled | undefined;
    let address = "";
    let settled = !adapter.dynamic;
    let moves = 0;

    const select = (entry: Labelled) => {
      selected?.host.removeAttribute("data-selected");
      entry.host.setAttribute("data-selected", "");
      selected = entry;
    };

    const label = ({ element: _, text, ...page }: FoundPost): Labelled => {
      const job = extractJob(text, {
        ...page,
        source: adapter.source,
        capturedAt: new Date().toISOString(),
      });

      const host = document.createElement("div");
      host.dataset.jobdar = job.id;
      const style = document.createElement("style");
      style.textContent = css;
      const mount = document.createElement("div");
      host.attachShadow({ mode: "open" }).append(style, mount);

      const entry = { job, text, host, mount };
      // a click picks the post for the popup; so does tabbing into the label
      host.addEventListener("click", () => select(entry));
      host.addEventListener("focusin", () => select(entry));
      return entry;
    };

    const find = (url: URL): FoundPost[] => {
      if (!adapter.matches(url, document)) return [];
      const posts = adapter.posts(document, url);
      // a thread is many posts: reading the whole page as one would be a guess
      if (posts.length > 0 || adapter === hackernews) return posts;
      // a page still drawing itself has not failed
      return settled ? generic.posts(document, url) : [];
    };

    /** Makes the labels on the page match the posts on it. Safe to repeat. */
    const scan = () => {
      if (location.href !== address) {
        address = location.href;
        moves = 0;
        if (adapter.dynamic) {
          settled = false;
          const here = address;
          ctx.setTimeout(() => {
            if (address !== here) return;
            settled = true;
            scan();
          }, GRACE);
        }
      }

      const next = find(new URL(address)).map((post) => {
        const old = labelled.find(
          ({ job, text }) => job.url === post.url && text === post.text,
        );
        const entry = old ?? label(post);
        // gone when the site redrew that part of the page
        const inPlace = entry.host.nextElementSibling === post.element;
        if (!inPlace && (!old || moves++ < MAX_MOVES)) {
          post.element.before(entry.host);
        }
        return entry;
      });
      if (
        next.length === labelled.length &&
        next.every((entry, i) => entry === labelled[i])
      ) {
        return;
      }

      for (const entry of labelled) {
        if (!next.includes(entry)) entry.host.remove();
      }
      if (selected && !next.includes(selected)) selected = undefined;
      labelled = next;
      root.render(
        <Labels labelled={next} ids={next.map(({ job }) => job.id)} />,
      );
    };

    scan();
    if (adapter.dynamic) {
      let waiting = false;
      // at most one scan every 150 ms, however busy the page is
      const soon = () => {
        if (waiting) return;
        waiting = true;
        ctx.setTimeout(() => {
          waiting = false;
          scan();
        }, 150);
      };
      const observer = new MutationObserver(soon);
      // the document, not its body: a site can throw away <html> itself and
      // draw a new one (React does, when the page the server sent does not fit)
      observer.observe(document, { childList: true, subtree: true });
      ctx.onInvalidated(() => observer.disconnect());
      // the address can change with nothing redrawn yet
      ctx.addEventListener(window, "wxt:locationchange", soon);
    }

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
