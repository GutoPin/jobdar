import { browser } from "wxt/browser";
import { readPage } from "../../adapters/page";
import type { SelectedRequest } from "../../lib/messages";
import type { JobPost } from "../../lib/model";
import { JobPostSchema } from "../../lib/schema";

const MAX_HTML = 5_000_000;

// runs in the page, nothing from outside is in scope
const grab = (max: number) =>
  /(?:^|\.)linkedin\.com$/.test(location.hostname)
    ? { url: location.href, html: "" }
    : {
        url: location.href,
        html: document.documentElement.outerHTML.slice(0, max),
      };

async function fromPage(tabId: number): Promise<JobPost | null> {
  // activeTab: only the tab the icon was clicked on
  const [frame] = await browser.scripting.executeScript({
    target: { tabId },
    func: grab,
    args: [MAX_HTML],
  });
  const job = frame?.result && readPage(frame.result, new Date().toISOString());
  return JobPostSchema.safeParse(job).data ?? null;
}

export async function selectedPost(): Promise<JobPost | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return null;
  try {
    const answer: unknown = await browser.tabs.sendMessage(tab.id, {
      type: "jobdar/selected",
    } satisfies SelectedRequest);
    return JobPostSchema.safeParse(answer).data ?? null;
  } catch {
    // no content script there
    return fromPage(tab.id).catch(() => null);
  }
}
