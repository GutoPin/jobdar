import { useEffect, useMemo, useState } from "react";
import { browser } from "wxt/browser";
import type { JobPost } from "../../lib/model";
import { t } from "../../lib/strings";
import { JobDetail } from "../../ui/JobDetail";
import { SaveButton, useSaved } from "../../ui/SaveButton";
import { selectedPost } from "./selected";

function Selected({ job }: { job: JobPost }) {
  const ids = useMemo(() => [job.id], [job.id]);
  const [saved, save] = useSaved(ids);
  return (
    <>
      <JobDetail job={job} />
      <SaveButton
        className="mt-4 rounded-sm bg-ink px-3 py-1.5 font-semibold text-white aria-pressed:bg-sea"
        saved={saved.has(job.id)}
        onSave={() => save(job)}
      />
    </>
  );
}

export function App() {
  // undefined while the tab has not answered yet
  const [job, setJob] = useState<JobPost | null>();

  useEffect(() => {
    selectedPost().then(setJob);
  }, []);

  if (job === undefined) return null;
  return (
    <main className="w-[360px] p-4 text-[13px] leading-snug">
      {job ? <Selected job={job} /> : <p>{t.noPost}</p>}
      <a
        className="mt-4 block w-fit text-mist underline underline-offset-2"
        href={browser.runtime.getURL("/dashboard.html")}
        target="_blank"
        rel="noreferrer"
      >
        {t.openBoard}
      </a>
    </main>
  );
}
