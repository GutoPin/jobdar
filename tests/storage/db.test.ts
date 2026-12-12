import "fake-indexeddb/auto";
import Dexie from "dexie";
import { beforeEach, describe, expect, it } from "vitest";
import { jobId } from "../../src/extract";
import type { JobPost, Profile } from "../../src/lib/model";
import {
  allJobs,
  db,
  dismiss,
  getAi,
  getProfile,
  getView,
  importJobs,
  removeJob,
  saveAi,
  savedIds,
  saveJob,
  saveProfile,
  saveView,
  setNotes,
  setStatus,
  visit,
} from "../../src/storage/db";

const post = (over: Partial<JobPost> = {}): JobPost => ({
  id: "a",
  url: "https://news.ycombinator.com/item?id=1",
  source: "hackernews",
  company: "Acme",
  stack: ["Go"],
  remote: "remote",
  locations: [],
  acceptsLatam: "unknown",
  capturedAt: "2026-11-01T10:00:00.000Z",
  ...over,
});

const me: Profile = {
  stack: ["TypeScript", "React"],
  minSalary: { min: 60000, currency: "USD", period: "year", raw: "60000 USD" },
  country: "Argentina",
  timezone: "America/Argentina/Buenos_Aires",
  remoteOnly: true,
};

beforeEach(async () => {
  await db.seen.clear();
  await db.view.clear();
  await db.jobs.clear();
  await db.profile.clear();
  await db.settings.clear();
});

describe("saveJob", () => {
  it("stores a new post as saved", async () => {
    await saveJob(post(), "2026-11-01T10:00:05.000Z");
    expect(await allJobs()).toEqual([
      {
        ...post(),
        status: "saved",
        statusAt: "2026-11-01T10:00:05.000Z",
        updatedAt: "2026-11-01T10:00:05.000Z",
      },
    ]);
  });

  it("keeps the status and the notes when a post is saved again", async () => {
    await saveJob(post(), "2026-11-01T10:00:00.000Z");
    await setStatus("a", "interview", "2026-11-02T10:00:00.000Z");
    await setNotes("a", "Call on Friday", "2026-11-03T10:00:00.000Z");

    await saveJob(
      post({ stack: ["Go", "Rust"], capturedAt: "2026-11-09T10:00:00.000Z" }),
      "2026-11-09T10:00:00.000Z",
    );

    expect(await allJobs()).toEqual([
      {
        ...post({
          stack: ["Go", "Rust"],
          capturedAt: "2026-11-09T10:00:00.000Z",
        }),
        status: "interview",
        notes: "Call on Friday",
        statusAt: "2026-11-02T10:00:00.000Z",
        updatedAt: "2026-11-03T10:00:00.000Z",
      },
    ]);
  });

  it("drops a field the post no longer has", async () => {
    await saveJob(post({ timezone: "EST" }), "2026-11-01T10:00:00.000Z");
    await saveJob(post(), "2026-11-02T10:00:00.000Z");
    expect(Object.keys((await allJobs())[0] ?? {})).not.toContain("timezone");
  });
});

describe("saveJob and what the AI filled in", () => {
  const salary = {
    min: 120000,
    currency: "USD",
    period: "year",
    raw: "from $120,000 USD per year",
  } as const;

  it("writes the filled fields over a post that was already saved", async () => {
    await saveJob(post(), "2026-11-02T10:00:00.000Z");
    await setStatus("a", "applied", "2026-11-03T10:00:00.000Z");
    await saveJob(
      post({ salary, fromAi: ["salary"] }),
      "2026-11-04T10:00:00.000Z",
    );
    const [job] = await allJobs();
    expect(job?.salary).toEqual(salary);
    expect(job?.fromAi).toEqual(["salary"]);
    expect(job?.status).toBe("applied");
  });

  it("keeps them when the page is read and saved again without asking", async () => {
    await saveJob(
      post({ salary, fromAi: ["salary"] }),
      "2026-11-02T10:00:00.000Z",
    );
    await saveJob(
      post({ capturedAt: "2026-11-09T10:00:00.000Z" }),
      "2026-11-09T10:00:00.000Z",
    );
    const [job] = await allJobs();
    expect(job?.salary).toEqual(salary);
    expect(job?.fromAi).toEqual(["salary"]);
    expect(job?.capturedAt).toBe("2026-11-09T10:00:00.000Z");
  });
});

describe("allJobs", () => {
  it("lists the most recently captured first", async () => {
    await saveJob(post({ id: "old" }), "2026-11-01T10:00:00.000Z");
    await saveJob(
      post({ id: "new", capturedAt: "2026-11-05T10:00:00.000Z" }),
      "2026-11-05T10:00:00.000Z",
    );
    expect((await allJobs()).map((job) => job.id)).toEqual(["new", "old"]);
  });
});

describe("savedIds", () => {
  it("tells which of the given posts are saved", async () => {
    await saveJob(post({ id: "a" }), "2026-11-01T10:00:00.000Z");
    await saveJob(post({ id: "c" }), "2026-11-01T10:00:00.000Z");
    expect(await savedIds(["a", "b", "c"])).toEqual(["a", "c"]);
    expect(await savedIds([])).toEqual([]);
  });
});

describe("setStatus and setNotes", () => {
  it("change one field and the time of the change", async () => {
    await saveJob(post(), "2026-11-01T10:00:00.000Z");
    await setStatus("a", "applied", "2026-11-02T10:00:00.000Z");
    expect((await allJobs())[0]).toMatchObject({
      status: "applied",
      updatedAt: "2026-11-02T10:00:00.000Z",
    });
    await setNotes("a", "Sent CV", "2026-11-03T10:00:00.000Z");
    expect((await allJobs())[0]).toMatchObject({
      status: "applied",
      notes: "Sent CV",
      updatedAt: "2026-11-03T10:00:00.000Z",
    });
  });

  it("do nothing for a post that is not saved", async () => {
    await setStatus("missing", "applied", "2026-11-02T10:00:00.000Z");
    await setNotes("missing", "x", "2026-11-02T10:00:00.000Z");
    expect(await allJobs()).toEqual([]);
  });
});

describe("removeJob", () => {
  it("removes that post and no other", async () => {
    await saveJob(post(), "2026-11-01T10:00:00.000Z");
    await saveJob(post({ id: "b" }), "2026-11-01T10:00:00.000Z");
    await removeJob("a");
    expect((await allJobs()).map(({ id }) => id)).toEqual(["b"]);
  });
});

describe("the profile", () => {
  it("is not there until it is saved", async () => {
    expect(await getProfile()).toBeUndefined();
  });

  it("comes back as it was saved, and there is only ever one", async () => {
    await saveProfile(me);
    expect(await getProfile()).toEqual(me);
    await saveProfile({ ...me, country: "Peru", remoteOnly: false });
    expect(await getProfile()).toEqual({
      ...me,
      country: "Peru",
      remoteOnly: false,
    });
    expect(await db.profile.count()).toBe(1);
  });
});

describe("the AI settings", () => {
  it("are not there until they are saved", async () => {
    expect(await getAi()).toBeUndefined();
  });

  it("come back as they were saved", async () => {
    await saveAi({ enabled: true, apiKey: "sk-ant-test" });
    await saveAi({ enabled: false, apiKey: "sk-ant-test" });
    expect(await getAi()).toEqual({ enabled: false, apiKey: "sk-ant-test" });
    expect(await db.settings.count()).toBe(1);
  });
});

describe("a database from before the AI settings existed", () => {
  it("keeps its posts and its profile", async () => {
    db.close();
    await Dexie.delete("jobdar");
    const old = new Dexie("jobdar");
    old.version(1).stores({ jobs: "id" });
    old.version(2).stores({ profile: "" });
    const saved = { ...post(), status: "offer", updatedAt: "2026-11-02" };
    await old.table("jobs").put(saved);
    await old.table("profile").put(me, "me");
    old.close();

    await db.open();
    expect(db.verno).toBe(5);
    expect(await allJobs()).toEqual([{ ...saved, id: jobId(saved.url) }]);
    expect(await getProfile()).toEqual(me);
    expect(await getAi()).toBeUndefined();
  });
});

describe("a database from before the profile existed", () => {
  it("keeps its saved posts and gains room for a profile", async () => {
    db.close();
    await Dexie.delete("jobdar");
    const old = new Dexie("jobdar");
    old.version(1).stores({ jobs: "id" });
    const saved = {
      ...post(),
      status: "interview",
      notes: "Call on Friday",
      updatedAt: "2026-11-02T10:00:00.000Z",
    };
    await old.table("jobs").put(saved);
    old.close();

    await db.open();
    expect(db.verno).toBe(5);
    expect(await allJobs()).toEqual([{ ...saved, id: jobId(saved.url) }]);
    expect(await getProfile()).toBeUndefined();
    await saveProfile(me);
    expect(await getProfile()).toEqual(me);
  });
});

describe("a database from before a Hacker News post kept its id", () => {
  it("moves each saved post to the id of its link, and keeps the newer of two", async () => {
    db.close();
    await Dexie.delete("jobdar");
    const old = new Dexie("jobdar");
    old.version(1).stores({ jobs: "id" });
    old.version(2).stores({ profile: "" });
    old.version(3).stores({ settings: "" });
    old.version(4).stores({ seen: "id, firstSeen", view: "" });
    const lever = { source: "lever", url: "https://jobs.lever.co/acme/1" };
    await old.table("jobs").bulkPut([
      {
        ...post({ id: "as-posted" }),
        status: "saved",
        updatedAt: "2026-11-02",
      },
      { ...post({ id: "edited" }), status: "applied", updatedAt: "2026-11-05" },
      { ...post({ id: "lever-1", ...lever }), status: "saved", updatedAt: "1" },
    ]);
    old.close();

    await db.open();
    expect(db.verno).toBe(5);
    const cards = (await allJobs()).map((job) => [job.id, job.status]);
    expect(Object.fromEntries(cards)).toEqual({
      [jobId(post().url)]: "applied",
      "lever-1": "saved",
    });
  });
});

describe("the posts of a thread", () => {
  const day = (n: number, hour = 10) =>
    `2026-11-${String(n).padStart(2, "0")}T${hour}:00:00.000Z`;

  it("are not new on the first visit", async () => {
    expect(await visit(["a", "b"], day(1))).toEqual({
      fresh: [],
      dismissed: [],
    });
  });

  it("are new when they were not there before, and for the rest of the day", async () => {
    await visit(["a", "b"], day(1));
    expect((await visit(["a", "b", "c"], day(2))).fresh).toEqual(["c"]);
    expect((await visit(["a", "b", "c"], day(2, 15))).fresh).toEqual(["c"]);
    expect((await visit(["a", "b", "c"], day(3))).fresh).toEqual([]);
  });

  describe("on a thread of two pages", () => {
    const posted = {
      a: day(1, 10),
      b: day(1, 10),
      c: day(1, 11),
      d: day(1, 11),
    };

    it("are not new when the second page is opened, whatever came with it", async () => {
      await visit(["a", "b"], day(1, 12), posted);
      expect((await visit(["b", "c", "d"], day(1, 13), posted)).fresh).toEqual(
        [],
      );
    });

    it("are not new again when a post seen on the first page lands there", async () => {
      await visit(["a", "b"], day(1, 12), posted);
      await visit(["c", "d"], day(1, 13), posted);
      expect((await visit(["b", "c", "d"], day(1, 14), posted)).fresh).toEqual(
        [],
      );
    });

    it("are new on the second page when written after the first visit", async () => {
      await visit(["a", "b"], day(1, 12), posted);
      const later = { ...posted, e: "2026-11-01T12:30:00.000Z" };
      expect((await visit(["b", "c", "e"], day(1, 13), later)).fresh).toEqual([
        "e",
      ]);
      expect((await visit(["b", "c", "e"], day(1, 14), later)).fresh).toEqual([
        "e",
      ]);
    });
  });

  it("are new on a second visit the same day", async () => {
    await visit(["a", "b"], day(1));
    expect((await visit(["a", "b", "c"], day(1, 18))).fresh).toEqual(["c"]);
    expect((await visit(["a", "b", "c"], day(2, 10))).fresh).toEqual([]);
  });

  it("are not new on a reload of the first visit", async () => {
    await visit(["a", "b"], day(1));
    expect((await visit(["a", "b"], day(1, 11))).fresh).toEqual([]);
  });

  it("does not take another thread's visit for this one's", async () => {
    await visit(["x"], day(1));
    expect((await visit(["a", "b"], day(2))).fresh).toEqual([]);
  });

  it("stay dismissed until brought back", async () => {
    await visit(["a", "b"], day(1));
    await dismiss("a", true, day(1));
    expect((await visit(["a", "b"], day(2))).dismissed).toEqual(["a"]);
    await dismiss("a", false, day(2));
    expect((await visit(["a", "b"], day(2))).dismissed).toEqual([]);
  });

  it("are forgotten after four months", async () => {
    await visit(["a"], "2026-06-01T10:00:00.000Z");
    await visit(["b"], day(1));
    expect(await db.seen.toCollection().primaryKeys()).toEqual(["b"]);
  });

  it("keeps the last filter", async () => {
    expect(await getView()).toBeUndefined();
    const view = { show: "good", fresh: true, dismissed: false } as const;
    await saveView(view);
    expect(await getView()).toEqual(view);
  });
});

describe("the date of a status", () => {
  it("changes with the status and not with the notes", async () => {
    await saveJob(post(), "2026-11-01");
    await setStatus("a", "applied", "2026-11-05");
    await setNotes("a", "hi", "2026-11-09");
    await setStatus("a", "applied", "2026-11-10");
    await saveJob(post(), "2026-11-11");
    expect((await allJobs())[0]).toMatchObject({
      status: "applied",
      statusAt: "2026-11-05",
      notes: "hi",
    });
  });
});

describe("importJobs", () => {
  const tracked = (
    id: string,
    updatedAt: string,
    notes: string,
    source = "lever",
  ) => ({
    ...post({ id, source }),
    status: "applied" as const,
    updatedAt,
    notes,
  });

  it("adds what is missing and keeps the newer copy of the rest", async () => {
    await importJobs([
      tracked("a", "2026-11-05", "mine"),
      tracked("b", "2026-11-05", "mine"),
    ]);
    const count = await importJobs([
      tracked("a", "2026-11-04", "older"),
      tracked("b", "2026-11-06", "newer"),
      tracked("c", "2026-11-01", "only there"),
    ]);
    expect(count).toBe(2);
    const notes = Object.fromEntries(
      (await allJobs()).map((j) => [j.id, j.notes]),
    );
    expect(notes).toEqual({ a: "mine", b: "newer", c: "only there" });
  });

  it("gives a Hacker News post from an older backup the id it has now", async () => {
    const count = await importJobs([
      tracked("as-posted", "2026-11-04", "first", "hackernews"),
      tracked("edited", "2026-11-06", "second", "hackernews"),
    ]);
    expect(count).toBe(1);
    expect((await allJobs()).map((j) => [j.id, j.notes])).toEqual([
      [jobId(post().url), "second"],
    ]);
  });
});
