import Dexie, { type EntityTable, type Table } from "dexie";
import { type AiSettings, keepFilled } from "../lib/ai";
import type { JobPost, Profile, Status, TrackedJob } from "../lib/model";

export const db = new Dexie("jobdar") as Dexie & {
  jobs: EntityTable<TrackedJob, "id">;
  profile: Table<Profile, string>;
  settings: Table<AiSettings, string>;
};

// never edit old versions
db.version(1).stores({ jobs: "id" });
// "" = key passed on put
db.version(2).stores({ profile: "" });

db.version(3).stores({ settings: "" });

const ME = "me";
const AI = "ai";

export function getAi(): Promise<AiSettings | undefined> {
  return db.settings.get(AI);
}

export async function saveAi(settings: AiSettings): Promise<void> {
  await db.settings.put(settings, AI);
}

export function getProfile(): Promise<Profile | undefined> {
  return db.profile.get(ME);
}

export async function saveProfile(profile: Profile): Promise<void> {
  await db.profile.put(profile, ME);
}

export function saveJob(post: JobPost, now: string): Promise<void> {
  return db.transaction("rw", db.jobs, async () => {
    const stored = await db.jobs.get(post.id);
    const { status, notes, updatedAt } = stored ?? {
      status: "saved",
      updatedAt: now,
    };
    await db.jobs.put({
      ...keepFilled(post, stored),
      status,
      updatedAt,
      ...(notes !== undefined && { notes }),
    });
  });
}

export function savedIds(ids: string[]): Promise<string[]> {
  return db.jobs.where("id").anyOf(ids).primaryKeys();
}

export async function allJobs(): Promise<TrackedJob[]> {
  const jobs = await db.jobs.toArray();
  return jobs.sort((a, b) => b.capturedAt.localeCompare(a.capturedAt));
}

export async function setStatus(id: string, status: Status, now: string) {
  await db.jobs.update(id, { status, updatedAt: now });
}

export async function removeJob(id: string) {
  await db.jobs.delete(id);
}

export async function setNotes(id: string, notes: string, now: string) {
  await db.jobs.update(id, { notes, updatedAt: now });
}
