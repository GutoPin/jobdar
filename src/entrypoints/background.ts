import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { fillJob } from "../lib/claude";
import { hasConsent } from "../lib/consent";
import type { StoreRequest } from "../lib/messages";
import { StoreRequestSchema } from "../lib/schema";
import { getAi, getProfile, savedIds, saveJob } from "../storage/db";

/** The AI settings, unless the user took back their consent in the browser. */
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
    case "jobdar/profile":
      // null and not undefined: a message cannot carry undefined
      return { profile: (await getProfile()) ?? null };
    case "jobdar/ai": {
      // yes or no: the key itself never leaves the background
      const ai = await allowedAi();
      return { enabled: Boolean(ai?.enabled && ai.apiKey) };
    }
    case "jobdar/fill":
      return fillJob(await allowedAi(), request.job, request.text);
  }
}

export default defineBackground(() => {
  // The browser stops this worker when it is idle and starts it again for the
  // next message. So the listener is added on every start, right away, and
  // nothing is kept in memory between messages: the database is the state.
  browser.runtime.onMessage.addListener(
    (message: unknown, _sender, sendResponse) => {
      // the sender may be a script running inside a web page: check the shape
      const request = StoreRequestSchema.safeParse(message);
      if (!request.success) return;
      answer(request.data).then(sendResponse, (error) =>
        sendResponse({ error: String(error) }),
      );
      // tells the browser the answer comes later, when the database is done
      return true;
    },
  );
});
