import { useEffect, useReducer, useState } from "react";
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
import { sendDismiss, sendFill, sendView, sendVisit } from "../../lib/send";
import { t } from "../../lib/strings";
import { NO_VIEW, shows, type View } from "../../lib/thread";
import { scoreJob } from "../../match/score";
import { AiButton, useAi } from "../../ui/AiButton";
import { JobLabel } from "../../ui/JobLabel";
import { matchParts } from "../../ui/label";
import css from "../../ui/label.css?inline";
import { useProfile } from "../../ui/profile";
import { SaveButton, useSaved } from "../../ui/SaveButton";
import { ThreadBar } from "../../ui/ThreadBar";

const GRACE = 3000;
// stop fighting pages that remove it
const MAX_MOVES = 10;

interface Labelled {
  job: JobPost;
  text: string;
  host: HTMLElement;
  mount: HTMLElement;
  rows: HTMLElement[];
  postedAt?: string | undefined;
}

function useThread(ids: string[], posted: Record<string, string>, on: boolean) {
  const [view, setView] = useState(NO_VIEW);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    if (!on) return;
    sendVisit(ids, posted).then(
      (visit) => {
        setFresh(new Set(visit.fresh));
        setDismissed(new Set(visit.dismissed));
        if (visit.view) setView(visit.view);
      },
      () => {},
    );
  }, [ids, posted, on]);

  return {
    view,
    fresh,
    dismissed,
    change: (next: View) => {
      setView(next);
      sendView(next).catch(() => {});
    },
    dismiss: async (id: string, gone: boolean) => {
      await sendDismiss(id, gone);
      setDismissed((before) => {
        const next = new Set(before);
        if (gone) next.add(id);
        else next.delete(id);
        return next;
      });
    },
  };
}

function Labels({
  labelled,
  ids,
  posted,
  bar,
}: {
  labelled: Labelled[];
  ids: string[];
  posted: Record<string, string>;
  bar: HTMLElement | undefined;
}) {
  const [saved, save] = useSaved(ids);
  const profile = useProfile();
  const aiOn = useAi();
  const thread = useThread(ids, posted, bar !== undefined);
  const [query, setQuery] = useState("");
  const [, redraw] = useReducer((count: number) => count + 1, 0);

  const posts = labelled.map((entry) => {
    const { id } = entry.job;
    const match = profile ? scoreJob(entry.job, profile) : undefined;
    const fresh = thread.fresh.has(id);
    const dismissed = thread.dismissed.has(id);
    const shown =
      !bar ||
      shows({ text: entry.text, match, fresh, dismissed }, thread.view, query);
    return { entry, match, fresh, dismissed, shown };
  });

  useEffect(() => {
    for (const { entry, shown } of posts) {
      for (const row of entry.rows) row.hidden = !shown;
    }
  });

  const labels = posts.map(({ entry, match, fresh, dismissed }, index) => {
    const { job, mount } = entry;
    const fill = async () => {
      entry.job = await sendFill(job, entry.text);
      if (saved.has(job.id)) await save(entry.job);
      redraw();
    };
    const dismiss = async () => {
      // the button is about to hide, hand the focus on
      const next = posts.slice(index + 1).find((post) => post.shown);
      await thread.dismiss(job.id, !dismissed).catch(() => {});
      if (!dismissed && !thread.view.dismissed) {
        next?.entry.mount.querySelector<HTMLElement>(".dismiss")?.focus();
      }
    };
    return createPortal(
      <JobLabel
        job={job}
        match={
          match && profile ? matchParts(match, profile.country) : undefined
        }
      >
        {fresh && <span className="fresh">{t.thread.isNew}</span>}
        {aiOn && !job.fromAi && missing(job).length > 0 && (
          <AiButton onFill={fill} />
        )}
        {job.fromAi?.length === 0 && (
          <span className="asked">{t.ai.nothing}</span>
        )}
        {bar && (
          <button type="button" className="dismiss" onClick={dismiss}>
            {dismissed ? t.thread.restore : t.thread.dismiss}
          </button>
        )}
        <SaveButton saved={saved.has(job.id)} onSave={() => save(job)} />
      </JobLabel>,
      mount,
      job.id,
    );
  });

  return (
    <>
      {bar &&
        createPortal(
          <ThreadBar
            view={thread.view}
            onView={thread.change}
            query={query}
            onQuery={setQuery}
            country={profile?.country}
            shown={posts.filter((post) => post.shown).length}
            total={posts.length}
            fresh={posts.filter((post) => post.fresh).length}
            dismissed={posts.filter((post) => post.dismissed).length}
          />,
          bar,
        )}
      {labels}
    </>
  );
}

function shadow(): { host: HTMLElement; mount: HTMLElement } {
  const host = document.createElement("div");
  const style = document.createElement("style");
  style.textContent = css;
  const mount = document.createElement("div");
  // the page has its own language
  mount.lang = t.lang;
  host.attachShadow({ mode: "open" }).append(style, mount);
  return { host, mount };
}

export default defineContentScript({
  // wxt needs these as literals
  matches: [
    "https://news.ycombinator.com/item*",
    "https://job-boards.greenhouse.io/*",
    "https://jobs.lever.co/*",
    "https://jobs.ashbyhq.com/*",
  ],

  main(ctx) {
    const adapter = ADAPTERS.find(({ host }) => host === location.hostname);
    if (!adapter) return;

    const root = createRoot(document.createElement("div"));
    let labelled: Labelled[] = [];
    let selected: Labelled | undefined;
    let address = "";
    let settled = !adapter.dynamic;
    let moves = 0;
    let bar: HTMLElement | undefined;

    const select = (entry: Labelled) => {
      selected?.host.removeAttribute("data-selected");
      entry.host.setAttribute("data-selected", "");
      selected = entry;
    };

    const label = ({
      element: _,
      rows = [],
      text,
      postedAt,
      ...page
    }: FoundPost): Labelled => {
      const job = extractJob(text, {
        ...page,
        source: adapter.source,
        capturedAt: new Date().toISOString(),
      });

      const { host, mount } = shadow();
      host.dataset.jobdar = job.id;

      const entry = { job, text, host, mount, rows, postedAt };
      host.addEventListener("click", () => select(entry));
      host.addEventListener("focusin", () => select(entry));
      return entry;
    };

    const find = (url: URL): FoundPost[] => {
      if (!adapter.matches(url, document)) return [];
      const posts = adapter.posts(document, url);
      // a thread is many posts, no fallback
      if (posts.length > 0 || adapter === hackernews) return posts;
      return settled ? generic.posts(document, url) : [];
    };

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
      const tree = next.length > 0 ? adapter.bar?.(document) : undefined;
      if (tree && !bar) {
        const { host, mount } = shadow();
        host.dataset.jobdarBar = "";
        tree.before(host);
        bar = mount;
      }
      root.render(
        <Labels
          labelled={next}
          ids={next.map(({ job }) => job.id)}
          posted={Object.fromEntries(
            next.flatMap(({ job, postedAt }) =>
              postedAt ? [[job.id, postedAt]] : [],
            ),
          )}
          bar={bar}
        />,
      );
    };

    scan();
    if (adapter.dynamic) {
      let waiting = false;
      const soon = () => {
        if (waiting) return;
        waiting = true;
        ctx.setTimeout(() => {
          waiting = false;
          scan();
        }, 150);
      };
      const observer = new MutationObserver(soon);
      // react can replace <html>
      observer.observe(document, { childList: true, subtree: true });
      ctx.onInvalidated(() => observer.disconnect());
      ctx.addEventListener(window, "wxt:locationchange", soon);
    }

    browser.runtime.onMessage.addListener(
      (message: SelectedRequest, _sender, sendResponse) => {
        if (message?.type !== "jobdar/selected") return;
        const onScreen = labelled.find(
          ({ host }) => host.getBoundingClientRect().bottom > 0,
        );
        sendResponse((selected ?? onScreen ?? labelled[0])?.job ?? null);
      },
    );
  },
});
