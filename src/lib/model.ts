export type Remote = "remote" | "hybrid" | "onsite" | "unknown";

export interface Salary {
  min?: number;
  max?: number;
  currency: string;
  period: "year" | "month" | "hour";
  raw: string;
}

export interface JobPost {
  id: string;
  url: string;
  source: string;
  company?: string;
  title?: string;
  stack: string[];
  salary?: Salary;
  remote: Remote;
  locations: string[];
  timezone?: string;
  visa?: boolean;
  acceptsLatam?: boolean | "unknown";
  capturedAt: string;
  // [] = asked, nothing found
  fromAi?: string[];
}

export type Status = "saved" | "applied" | "interview" | "offer" | "rejected";

export interface TrackedJob extends JobPost {
  status: Status;
  statusAt?: string;
  notes?: string;
  updatedAt: string;
}

export interface Profile {
  stack: string[];
  minSalary?: Salary;
  country: string;
  timezone: string;
  remoteOnly: boolean;
  // would move for a job that sponsors the visa
  relocate?: boolean;
}
