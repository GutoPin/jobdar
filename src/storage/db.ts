import Dexie, { type EntityTable, type Table } from "dexie";
import { linkId } from "../extract";
import { type AiSettings, keepFilled } from "../lib/ai";
import type { JobPost, Profile, Status, TrackedJob } from "../lib/model";
import type { View } from "../lib/thread";

interface Seen {
  id: string;
  firstSeen: string;
  dismissed?: boolean;
}

export const db = new Dexie("jobdar") as Dexie & {
  jobs: EntityTable<TrackedJob, "id">;
  profile: Table<Profile, string>;
  settings: Table<AiSettings, string>;
  seen: EntityTable<Seen, "id">;
  view: Table<View, string>;
};

// never edit old versions
db.version(1).stores({ jobs: "id" });
// "" = key passed on put
db.version(2).stores({ profile: "" });

db.version(3).stores({ settings: "" });
db.version(4).stores({ seen: "id, firstSeen", view: "" });
db.version(5).upgrade(async (tx) => {
  const jobs = tx.table<TrackedJob, string>("jobs");
  const old = await jobs.toArray();
  await jobs.clear();
  await jobs.bulkPut(rekey(old));
});

// ids from before linkId, and two cards for one post
function rekey(jobs: TrackedJob[]): TrackedJob[] {
  const byId = new Map<string, TrackedJob>();
  for (const old of jobs) {
    const job = { ...old, id: linkId(old) ?? old.id };
    const other = byId.get(job.id);
    if (!other || job.updatedAt > other.updatedAt) byId.set(job.id, job);
  }
  return [...byId.values()];
}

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
    const { status, statusAt, notes, updatedAt } = stored ?? {
      status: "saved",
      statusAt: now,
      updatedAt: now,
    };
    await db.jobs.put({
      ...keepFilled(post, stored),
      status,
      updatedAt,
      ...(statusAt !== undefined && { statusAt }),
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
  const job = await db.jobs.get(id);
  if (!job || job.status === status) return;
  await db.jobs.update(id, { status, statusAt: now, updatedAt: now });
}

export function importJobs(backup: TrackedJob[]): Promise<number> {
  const jobs = rekey(backup);
  return db.transaction("rw", db.jobs, async () => {
    const mine = await db.jobs.bulkGet(jobs.map((job) => job.id));
    const newer = jobs.filter(
      (job, i) => job.updatedAt > (mine[i]?.updatedAt ?? ""),
    );
    await db.jobs.bulkPut(newer);
    return newer.length;
  });
}

export async function removeJob(id: string) {
  await db.jobs.delete(id);
}

export async function setNotes(id: string, notes: string, now: string) {
  await db.jobs.update(id, { notes, updatedAt: now });
}

const HOUR = 3_600_000;
const before = (now: string, ms: number) =>
  new Date(Date.parse(now) - ms).toISOString();

export function visit(
  ids: string[],
  now: string,
  posted: Record<string, string> = {},
) {
  return db.transaction("rw", db.seen, async () => {
    await db.seen
      .where("firstSeen")
      .below(before(now, 120 * 24 * HOUR))
      .delete();
    const known = (await db.seen.bulkGet(ids)).filter(
      (row) => row !== undefined,
    );
    const have = new Set(known.map((row) => row.id));
    const added = [...new Set(ids)].filter((id) => !have.has(id));
    await db.seen.bulkAdd(added.map((id) => ({ id, firstSeen: now })));

    // new for 12 hours when written after the first visit, so a page opened
    // later is not new. no time on the post: when it was first seen counts
    const since = before(now, 12 * HOUR);
    const first = known.map((row) => row.firstSeen).sort()[0];
    const written = new Map(Object.entries(posted));
    const late = (id: string, seen: string) =>
      first !== undefined && seen > since && (written.get(id) ?? seen) > first;
    return {
      fresh: [
        ...known
          .filter((row) => late(row.id, row.firstSeen))
          .map(({ id }) => id),
        ...added.filter((id) => late(id, now)),
      ],
      dismissed: known.filter((row) => row.dismissed).map((row) => row.id),
    };
  });
}

export async function dismiss(id: string, dismissed: boolean, now: string) {
  const row = await db.seen.get(id);
  await db.seen.put({ firstSeen: now, ...row, id, dismissed });
}

export async function getView(): Promise<View | undefined> {
  return db.view.get(ME);
}

export async function saveView(view: View): Promise<void> {
  await db.view.put(view, ME);
}
