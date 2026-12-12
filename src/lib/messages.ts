import type { z } from "zod";
import type { StoreRequestSchema } from "./schema";

export interface SelectedRequest {
  type: "jobdar/selected";
}

export type StoreRequest = z.infer<typeof StoreRequestSchema>;
