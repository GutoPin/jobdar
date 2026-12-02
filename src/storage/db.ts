import Dexie, { type EntityTable, type Table } from "dexie";
import { type AiSettings, keepFilled } from "../lib/ai";
import type { JobPost, Profile, Status, TrackedJob } from "../lib/model";

export const db = new Dexie("jobdar") as Dexie & {
  jobs: EntityTable<TrackedJob, "id">;
  profile: Table<Profile, string>;
  settings: Table<AiSettings, string>;
};

// Schema changes go in a new db.version(2).stores(...).upgrade(...) below this
// one. Version 1 stays as it is, so a browser that still has the old data can
// be brought forward. Only `id` is indexed: the board holds hundreds of posts
// at most and filters them in memory.
db.version(1).stores({ jobs: "id" });
// Version 2 adds a table and changes nothing in `jobs`, so there is no
// upgrade function: Dexie creates the new table and leaves the saved posts
// alone. The profile is one row under a fixed key; "" means the key is given
// when saving instead of being a field, so the row is the Profile as it is.
db.version(2).stores({ profile: "" });

// Version 3 adds the AI settings the same way: one row under a fixed key.
db.version(3).stores({ settings: "" });

const ME = "me";
const AI = "ai";

/** The AI settings, if the user has ever saved them. The key lives here only. */
export function getAi(): Promise<AiSettings | undefined> {
  return db.settings.get(AI);
}

export async function saveAi(settings: AiSettings): Promise<void> {
  await db.settings.put(settings, AI);
}

/** The user's profile, if they have filled it in. */
export function getProfile(): Promise<Profile | undefined> {
  return db.profile.get(ME);
}

export async function saveProfile(profile: Profile): Promise<void> {
  await db.profile.put(profile, ME);
}

/**
 * Saves a post. Saving one that is already there refreshes what was read from
 * the page and keeps what the user added: status, notes and when they changed.
 * It also keeps what the AI filled in, which reading the page does not find.
 */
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

/** Which of these posts are saved. */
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
