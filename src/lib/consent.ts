import { browser } from "wxt/browser";

/** What leaves the browser when the AI is used, in Firefox's own terms. */
const DATA = ["websiteContent", "authenticationInfo"];

/**
 * Firefox asks the user itself before an extension sends data out, and lets
 * them take it back later. Call it directly from a click. Chrome has no such
 * prompt: there, switching the AI on is the consent.
 */
export function askConsent(): Promise<boolean> {
  if (!import.meta.env.FIREFOX) return Promise.resolve(true);
  return browser.permissions.request({ data_collection: DATA } as object);
}

export async function hasConsent(): Promise<boolean> {
  if (!import.meta.env.FIREFOX) return true;
  // a Firefox field the shared types do not have
  const granted = (await browser.permissions.getAll()) as {
    data_collection?: string[];
  };
  return DATA.every((kind) => granted.data_collection?.includes(kind));
}
