import { browser } from "wxt/browser";
import type { StoreRequest } from "./messages";
import type { JobPost, Profile } from "./model";

async function ask(request: StoreRequest): Promise<{
  ids?: string[];
  profile?: Profile | null;
  enabled?: boolean;
  job?: JobPost;
}> {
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

/** Asks the background for the user's profile; null when there is none yet. */
export async function sendProfile(): Promise<Profile | null> {
  return (await ask({ type: "jobdar/profile" })).profile ?? null;
}

/** Asks the background whether the AI is switched on. */
export async function sendAi(): Promise<boolean> {
  return (await ask({ type: "jobdar/ai" })).enabled ?? false;
}

/**
 * Asks the background to send one post to the AI. Resolves with the post and
 * what was filled in; rejects with the kind of failure as the message.
 */
export async function sendFill(job: JobPost, text: string): Promise<JobPost> {
  return (await ask({ type: "jobdar/fill", job, text })).job ?? job;
}
