import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import type { StoreRequest } from "../lib/messages";
import { StoreRequestSchema } from "../lib/schema";
import { savedIds, saveJob } from "../storage/db";

async function answer(request: StoreRequest) {
  if (request.type === "jobdar/save") {
    await saveJob(request.job, new Date().toISOString());
    return { ok: true };
  }
  return { ids: await savedIds(request.ids) };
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
