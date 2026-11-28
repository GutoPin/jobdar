import { browser } from "wxt/browser";
import type { SelectedRequest } from "../../lib/messages";
import type { JobPost } from "../../lib/model";
import { JobPostSchema } from "../../lib/schema";

/** The post selected in the tab the popup was opened on, if it has one. */
export async function selectedPost(): Promise<JobPost | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return null;
  try {
    const answer: unknown = await browser.tabs.sendMessage(tab.id, {
      type: "jobdar/selected",
    } satisfies SelectedRequest);
    // the answer was built from a web page: check it before trusting its shape
    return JobPostSchema.safeParse(answer).data ?? null;
  } catch {
    // no content script answered: this tab is not a supported page
    return null;
  }
}
