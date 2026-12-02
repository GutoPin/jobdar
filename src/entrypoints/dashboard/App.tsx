import { liveQuery } from "dexie";
import { type DragEvent, useEffect, useId, useState } from "react";
import { browser } from "wxt/browser";
import {
  type Filters,
  filterJobs,
  NO_FILTERS,
  STATUSES,
  techsOf,
} from "../../lib/board";
import { toCsv, toJson } from "../../lib/export";
import type { Profile, Remote, Status, TrackedJob } from "../../lib/model";
import { t } from "../../lib/strings";
import { scoreJob } from "../../match/score";
import { allJobs, removeJob, setNotes, setStatus } from "../../storage/db";
import { JobLabel } from "../../ui/JobLabel";
import { matchParts } from "../../ui/label";
import { useProfile } from "../../ui/profile";

/** Marks a drag as one of our cards, so a dragged file or text is refused. */
const CARD = "application/x-jobdar";
const MODES: Remote[] = ["remote", "hybrid", "onsite"];
const field = "rounded-sm border border-line bg-white px-2 py-1";
const now = () => new Date().toISOString();

/** The saved posts, read again whenever the table changes, in any tab. */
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
  return (
    <article className="rounded-sm border border-line bg-white p-3">
      {/* Only this part drags: text inside a draggable element cannot be selected with the mouse, and the notes are below. */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: dragging is the mouse way; the select below moves the card from the keyboard */}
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
      {/* saved on every keystroke: closing the tab must not lose a note */}
      <textarea
        className={`${field} mt-2 block w-full`}
        rows={2}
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
        // without this the browser refuses the drop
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
      <ul className="mt-2 grid gap-2">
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

  if (jobs === undefined) return null;
  if (jobs === "failed") return <p className="p-6">{t.loadFailed}</p>;

  const shown = filterJobs(jobs, filters);
  const set = (change: Partial<Filters>) =>
    setFilters({ ...filters, ...change });

  return (
    <div className="min-h-screen bg-paper p-6 text-sm">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="mr-auto border-l-2 border-ink pl-2 text-xl font-semibold">
          {t.board}
        </h1>
        <a
          className="underline underline-offset-2"
          href={browser.runtime.getURL("/options.html")}
        >
          {t.openProfile}
        </a>
        <button
          className={`${field} font-semibold`}
          type="button"
          // the mark at the start tells Excel the file is UTF-8
          onClick={() =>
            download("jobdar.csv", "text/csv", `\uFEFF${toCsv(jobs)}`)
          }
        >
          {t.exportCsv}
        </button>
        <button
          className={`${field} font-semibold`}
          type="button"
          onClick={() =>
            download("jobdar.json", "application/json", toJson(jobs))
          }
        >
          {t.exportJson}
        </button>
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
        <label className="flex items-center gap-2 pb-1.5">
          <input
            type="checkbox"
            checked={filters.withSalary}
            onChange={(event) => set({ withSalary: event.target.checked })}
          />
          {t.withSalary}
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
