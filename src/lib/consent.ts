import { browser } from "wxt/browser";

const DATA = ["websiteContent", "authenticationInfo"];

export function askConsent(): Promise<boolean> {
  if (!import.meta.env.FIREFOX) return Promise.resolve(true);
  return browser.permissions.request({ data_collection: DATA } as object);
}

export async function hasConsent(): Promise<boolean> {
  if (!import.meta.env.FIREFOX) return true;
  // firefox only field
  const granted = (await browser.permissions.getAll()) as {
    data_collection?: string[];
  };
  return DATA.every((kind) => granted.data_collection?.includes(kind));
}
