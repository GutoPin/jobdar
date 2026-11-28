import { browser } from "wxt/browser";
import type { StoreRequest } from "./messages";
import type { JobPost } from "./model";

async function ask(request: StoreRequest): Promise<{ ids?: string[] }> {
  const answer = await browser.runtime.sendMessage(request);
  // no answer at all means the background refused the message
  if (!answer || answer.error) throw new Error(answer?.error ?? "no answer");
  return answer;
}

/** Asks the background to save a post. Rejects if it could not. */
export async function sendSave(job: JobPost): Promise<void> {
  await ask({ type: "jobdar/save", job });
}

/** Asks the background which of these posts are saved. */
export async function sendSaved(ids: string[]): Promise<string[]> {
  return (await ask({ type: "jobdar/saved", ids })).ids ?? [];
}
