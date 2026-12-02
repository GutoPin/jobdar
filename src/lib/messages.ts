import type { JobPost } from "./model";

export interface SelectedRequest {
  type: "jobdar/selected";
}

export type StoreRequest =
  | { type: "jobdar/save"; job: JobPost }
  | { type: "jobdar/saved"; ids: string[] }
  | { type: "jobdar/profile" }
  | { type: "jobdar/ai" }
  | { type: "jobdar/fill"; job: JobPost; text: string };
