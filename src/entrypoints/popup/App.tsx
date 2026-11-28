import { useEffect, useState } from "react";
import type { JobPost } from "../../lib/model";
import { t } from "../../lib/strings";
import { JobDetail } from "../../ui/JobDetail";
import { selectedPost } from "./selected";

export function App() {
  // undefined while the tab has not answered yet
  const [job, setJob] = useState<JobPost | null>();

  useEffect(() => {
    selectedPost().then(setJob);
  }, []);

  if (job === undefined) return null;
  return (
    <main className="w-[360px] p-4 text-[13px] leading-snug">
      {job ? <JobDetail job={job} /> : <p>{t.noPost}</p>}
    </main>
  );
}
