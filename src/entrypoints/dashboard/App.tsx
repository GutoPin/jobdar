import { liveQuery } from "dexie";
import { type DragEvent, useEffect, useId, useState } from "react";
import { browser } from "wxt/browser";
import {
  daysWaiting,
  type Filters,
  filterJobs,
  isStale,
  NO_FILTERS,
  ORDERS,
  type Order,
  STATUSES,
  sortJobs,
  techsOf,
} from "../../lib/board";
import { fromJson, toCsv, toJson } from "../../lib/export";
import type { Profile, Remote, Status, TrackedJob } from "../../lib/model";
import { t } from "../../lib/strings";
import { scoreJob } from "../../match/score";
import {
  allJobs,
  importJobs,
  removeJob,
  setNotes,
  setStatus,
} from "../../storage/db";
import { JobLabel } from "../../ui/JobLabel";
import { matchParts } from "../../ui/label";
import { useProfile } from "../../ui/profile";

const CARD = "application/x-jobdar";
const MODES: Remote[] = ["remote", "hybrid", "onsite"];
const field = "h-9 rounded-sm border border-line bg-white px-2";
const action =
  "h-9 cursor-pointer rounded-sm px-2 leading-9 font-medium hover:bg-white";
const now = () => new Date().toISOString();

function useJobs() {
  const [jobs, setJobs] = useState<TrackedJob[] | "failed">();
  useEffect(() => {
    const subscription = liveQuery(allJobs).subscribe({
      next: setJobs,
      error: () => setJobs("failed"),
    });
    return () => subscription.unsubscribe();
  }, []);
  return jobs;
}

function download(name: string, type: string, text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

type MaybeProfile = Profile | null | undefined;

function Card({ job, profile }: { job: TrackedJob; profile: MaybeProfile }) {
  const name = job.company ?? job.title ?? t.noTitle;
  const days = daysWaiting(job, Date.now());
  const stale = isStale(job, Date.now());
  return (
    <article className="rounded-sm border border-line bg-white p-3">
      {/* only this part drags, or the notes can't be selected */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the select covers the keyboard */}
      <div
        className="cursor-grab"
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData(CARD, job.id);
          event.dataTransfer.effectAllowed = "move";
        }}
      >
        <h3 className="font-semibold">
          <a
            className="underline-offset-2 hover:underline"
            href={job.url}
            target="_blank"
            rel="noreferrer"
            draggable={false}
          >
            {name}
          </a>
        </h3>
        {job.company && job.title && <p className="text-mist">{job.title}</p>}
        <JobLabel
          job={job}
          match={
            profile
              ? matchParts(scoreJob(job, profile), profile.country)
              : undefined
          }
        />
      </div>
      {days !== undefined && (
        <p className={stale ? "font-semibold text-brick" : "text-mist"}>
          {stale ? t.stale(days) : t.waiting(days)}
        </p>
      )}
      <div className="mt-2 flex items-center justify-between gap-2">
        <select
          aria-label={t.moveTo}
          className={`${field} text-ink`}
          value={job.status}
          onChange={(event) =>
            setStatus(job.id, event.target.value as Status, now())
          }
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {t.status[status]}
            </option>
          ))}
        </select>
        <button
          className="text-mist underline-offset-2 hover:text-brick hover:underline"
          type="button"
          aria-label={t.remove(name)}
          onClick={() => {
            if (window.confirm(t.confirmRemove(name))) removeJob(job.id);
          }}
        >
          {t.removeShort}
        </button>
      </div>
      {/* saved per keystroke */}
      <textarea
        className="mt-2 field-sizing-content block min-h-9 w-full resize-y rounded-sm border border-line bg-white px-2 py-1.5"
        rows={1}
        aria-label={t.notes}
        placeholder={t.notes}
        defaultValue={job.notes ?? ""}
        onChange={(event) => setNotes(job.id, event.target.value, now())}
      />
    </article>
  );
}

function Column({
  status,
  jobs,
  profile,
}: {
  status: Status;
  jobs: TrackedJob[];
  profile: MaybeProfile;
}) {
  const heading = useId();
  const [over, setOver] = useState(false);
  const ours = (event: DragEvent) => event.dataTransfer.types.includes(CARD);
  return (
    <section
      className={`min-h-32 min-w-0 border-t-2 border-ink pt-2 ${over ? "bg-white/70" : ""}`}
      aria-labelledby={heading}
      onDragOver={(event) => {
        if (!ours(event)) return;
        // or no drop
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        setOver(false);
        if (ours(event))
          setStatus(event.dataTransfer.getData(CARD), status, now());
      }}
    >
      <h2
        id={heading}
        className="flex items-baseline justify-between font-semibold"
      >
        {t.status[status]}
        <span className="font-normal text-mist">{jobs.length}</span>
      </h2>
      {jobs.length === 0 && (
        <p className="mt-2 rounded-sm border border-dashed border-line px-3 py-6 text-center text-mist">
          {t.emptyColumn}
        </p>
      )}
      <ul className="mt-2 grid gap-3">
        {jobs.map((job) => (
          <li key={job.id}>
            <Card job={job} profile={profile} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function App() {
  const jobs = useJobs();
  const profile = useProfile();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [order, setOrder] = useState<Order>("recent");
  const [onlyStale, setOnlyStale] = useState(false);
  const [message, setMessage] = useState("");

  if (jobs === undefined) return null;
  if (jobs === "failed") return <p className="p-6">{t.loadFailed}</p>;

  const stale = (job: TrackedJob) => isStale(job, Date.now());
  const shown = sortJobs(
    filterJobs(jobs, filters).filter((job) => !onlyStale || stale(job)),
    order,
    (job) => (profile ? scoreJob(job, profile).score : 0),
  );
  const restore = async (file: File | undefined) => {
    if (!file) return;
    const backup = fromJson(await file.text());
    setMessage(backup ? t.imported(await importJobs(backup)) : t.importFailed);
  };
  const set = (change: Partial<Filters>) =>
    setFilters({ ...filters, ...change });

  return (
    <div className="min-h-screen bg-paper p-6 text-sm">
      <header className="flex flex-wrap items-center gap-x-1 gap-y-3">
        <h1 className="mr-auto border-l-2 border-ink pl-2 text-xl font-semibold">
          {t.board}
        </h1>
        <a className={action} href={browser.runtime.getURL("/options.html")}>
          {t.openProfile}
        </a>
        <button
          className={action}
          type="button"
          // bom for excel
          onClick={() =>
            download("jobdar.csv", "text/csv", `\uFEFF${toCsv(jobs)}`)
          }
        >
          {t.exportCsv}
        </button>
        <button
          className={action}
          type="button"
          onClick={() =>
            download("jobdar.json", "application/json", toJson(jobs))
          }
        >
          {t.exportJson}
        </button>
        <label
          className={`${action} focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-sea`}
        >
          {t.importJson}
          <input
            className="sr-only"
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              restore(event.target.files?.[0]);
              // lets the same file be picked again
              event.target.value = "";
            }}
          />
        </label>
        <p role="status" className="basis-full text-mist empty:hidden">
          {message}
        </p>
      </header>

      <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-3">
        <label className="grid gap-1 text-mist">
          {t.search}
          <input
            className={`${field} w-80 text-ink`}
            type="search"
            placeholder={t.searchHint}
            value={filters.text}
            onChange={(event) => set({ text: event.target.value })}
          />
        </label>
        <label className="grid gap-1 text-mist">
          {t.tech}
          <select
            className={`${field} text-ink`}
            value={filters.tech}
            onChange={(event) => set({ tech: event.target.value })}
          >
            <option value="">{t.anyTech}</option>
            {techsOf(jobs).map((tech) => (
              <option key={tech}>{tech}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-mist">
          {t.mode}
          <select
            className={`${field} text-ink`}
            value={filters.remote}
            onChange={(event) =>
              set({ remote: event.target.value as Remote | "" })
            }
          >
            <option value="">{t.anyMode}</option>
            {MODES.map((mode) => (
              <option key={mode} value={mode}>
                {t.remote[mode]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex h-9 items-center gap-2">
          <input
            type="checkbox"
            checked={filters.withSalary}
            onChange={(event) => set({ withSalary: event.target.checked })}
          />
          {t.withSalary}
        </label>
        <label className="flex h-9 items-center gap-2">
          <input
            type="checkbox"
            checked={onlyStale}
            onChange={(event) => setOnlyStale(event.target.checked)}
          />
          {t.followUp(jobs.filter(stale).length)}
        </label>
        <label className="ml-auto grid gap-1 text-mist">
          {t.order}
          <select
            className={`${field} text-ink`}
            value={order}
            onChange={(event) => setOrder(event.target.value as Order)}
          >
            {ORDERS.filter((by) => by !== "score" || profile).map((by) => (
              <option key={by} value={by}>
                {t.orders[by]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {jobs.length === 0 && <p className="mt-8 max-w-prose">{t.emptyBoard}</p>}
      {jobs.length > 0 && shown.length === 0 && (
        <p className="mt-8 max-w-prose">{t.noMatch}</p>
      )}
      {jobs.length > 0 && (
        <main className="mt-6 grid items-start gap-4 lg:grid-cols-5">
          {STATUSES.map((status) => (
            <Column
              key={status}
              status={status}
              profile={profile}
              jobs={shown.filter((job) => job.status === status)}
            />
          ))}
        </main>
      )}
    </div>
  );
}
