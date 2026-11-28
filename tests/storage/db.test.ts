import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import type { JobPost } from "../../src/lib/model";
import {
  allJobs,
  db,
  savedIds,
  saveJob,
  setNotes,
  setStatus,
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

beforeEach(() => db.jobs.clear());

describe("saveJob", () => {
  it("stores a new post as saved", async () => {
    await saveJob(post(), "2026-11-01T10:00:05.000Z");
    expect(await allJobs()).toEqual([
      { ...post(), status: "saved", updatedAt: "2026-11-01T10:00:05.000Z" },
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
