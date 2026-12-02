import type { JobPost } from "./model";
import type { View } from "./thread";

export interface SelectedRequest {
  type: "jobdar/selected";
}

export type StoreRequest =
  | { type: "jobdar/save"; job: JobPost }
  | { type: "jobdar/saved"; ids: string[] }
  | { type: "jobdar/visit"; ids: string[] }
  | { type: "jobdar/dismiss"; id: string; dismissed: boolean }
  | { type: "jobdar/view"; view: View }
  | { type: "jobdar/profile" }
  | { type: "jobdar/ai" }
  | { type: "jobdar/fill"; job: JobPost; text: string };
