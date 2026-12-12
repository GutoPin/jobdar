import { browser } from "wxt/browser";
import type { StoreRequest } from "./messages";
import type { JobPost, Profile } from "./model";
import type { View } from "./thread";

async function ask(request: StoreRequest): Promise<{
  ids?: string[];
  profile?: Profile | null;
  enabled?: boolean;
  job?: JobPost;
  fresh?: string[];
  dismissed?: string[];
  view?: View | null;
}> {
  const answer = await browser.runtime.sendMessage(request);
  if (!answer || answer.error) throw new Error(answer?.error ?? "no answer");
  return answer;
}

export async function sendSave(job: JobPost): Promise<void> {
  await ask({ type: "jobdar/save", job });
}

export async function sendSaved(ids: string[]): Promise<string[]> {
  return (await ask({ type: "jobdar/saved", ids })).ids ?? [];
}

export async function sendVisit(ids: string[], posted: Record<string, string>) {
  const { fresh, dismissed, view } = await ask({
    type: "jobdar/visit",
    ids,
    posted,
  });
  return { fresh: fresh ?? [], dismissed: dismissed ?? [], view };
}

export async function sendDismiss(id: string, dismissed: boolean) {
  await ask({ type: "jobdar/dismiss", id, dismissed });
}

export async function sendView(view: View) {
  await ask({ type: "jobdar/view", view });
}

export async function sendProfile(): Promise<Profile | null> {
  return (await ask({ type: "jobdar/profile" })).profile ?? null;
}

export async function sendAi(): Promise<boolean> {
  return (await ask({ type: "jobdar/ai" })).enabled ?? false;
}

export async function sendFill(job: JobPost, text: string): Promise<JobPost> {
  return (await ask({ type: "jobdar/fill", job, text })).job ?? job;
}
