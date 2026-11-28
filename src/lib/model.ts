export type Remote = "remote" | "hybrid" | "onsite" | "unknown";

export interface Salary {
  min?: number;
  max?: number;
  currency: string;
  period: "year" | "month" | "hour";
  /** original text, shown as written */
  raw: string;
}

export interface JobPost {
  /** hash of url + title */
  id: string;
  url: string;
  source: string;
  company?: string;
  title?: string;
  stack: string[];
  salary?: Salary;
  remote: Remote;
  /** countries or regions the post limits the role to */
  locations: string[];
  timezone?: string;
  visa?: boolean;
  acceptsLatam?: boolean | "unknown";
  /** ISO date */
  capturedAt: string;
  /**
   * Which fields the AI filled in: "salary", "remote", "locations". Missing
   * when the AI was never asked about this post; empty when it found nothing.
   */
  fromAi?: string[];
}

export type Status = "saved" | "applied" | "interview" | "offer" | "rejected";

export interface TrackedJob extends JobPost {
  status: Status;
  notes?: string;
  updatedAt: string;
}

export interface Profile {
  stack: string[];
  minSalary?: Salary;
  country: string;
  timezone: string;
  remoteOnly: boolean;
}
