import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { fillJob } from "../lib/claude";
import { hasConsent } from "../lib/consent";
import type { StoreRequest } from "../lib/messages";
import { StoreRequestSchema } from "../lib/schema";
import {
  dismiss,
  getAi,
  getProfile,
  getView,
  savedIds,
  saveJob,
  saveView,
  visit,
} from "../storage/db";

async function allowedAi() {
  return (await hasConsent()) ? getAi() : undefined;
}

async function answer(request: StoreRequest) {
  switch (request.type) {
    case "jobdar/save":
      await saveJob(request.job, new Date().toISOString());
      return { ok: true };
    case "jobdar/saved":
      return { ids: await savedIds(request.ids) };
    case "jobdar/visit":
      return {
        ...(await visit(request.ids, new Date().toISOString(), request.posted)),
        view: (await getView()) ?? null,
      };
    case "jobdar/dismiss":
      await dismiss(request.id, request.dismissed, new Date().toISOString());
      return { ok: true };
    case "jobdar/view":
      await saveView(request.view);
      return { ok: true };
    case "jobdar/profile":
      // messages drop undefined
      return { profile: (await getProfile()) ?? null };
    case "jobdar/ai": {
      // never send the key
      const ai = await allowedAi();
      return { enabled: Boolean(ai?.enabled && ai.apiKey) };
    }
    case "jobdar/fill":
      return fillJob(await allowedAi(), request.job, request.text);
  }
}

export default defineBackground(() => {
  // register on every start, the worker sleeps
  browser.runtime.onInstalled.addListener(({ reason }) => {
    if (reason !== "install") return;
    browser.tabs.create({ url: browser.runtime.getURL("/options.html") });
  });
  browser.runtime.onMessage.addListener(
    (message: unknown, _sender, sendResponse) => {
      // untrusted sender
      const request = StoreRequestSchema.safeParse(message);
      if (!request.success) return;
      answer(request.data).then(sendResponse, (error) =>
        sendResponse({ error: String(error) }),
      );
      // async answer
      return true;
    },
  );
});
