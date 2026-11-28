import type { JobPost } from "./model";

/** Popup to content script: which post is selected in this tab? */
export interface SelectedRequest {
  type: "jobdar/selected";
}

/**
 * Content script or popup to background. A content script runs inside the web
 * page's origin and cannot open the extension's database, so it asks.
 */
export type StoreRequest =
  | { type: "jobdar/save"; job: JobPost }
  | { type: "jobdar/saved"; ids: string[] }
  | { type: "jobdar/profile" };
