import { browser } from "wxt/browser";
import type { SelectedRequest } from "../../lib/messages";
import type { JobPost } from "../../lib/model";
import { JobPostSchema } from "../../lib/schema";

export async function selectedPost(): Promise<JobPost | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return null;
  try {
    const answer: unknown = await browser.tabs.sendMessage(tab.id, {
      type: "jobdar/selected",
    } satisfies SelectedRequest);
    return JobPostSchema.safeParse(answer).data ?? null;
  } catch {
    return null;
  }
}
