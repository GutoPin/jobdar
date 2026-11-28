import { useEffect, useMemo, useState } from "react";
import { browser } from "wxt/browser";
import type { JobPost, Profile } from "../../lib/model";
import { t } from "../../lib/strings";
import { scoreJob } from "../../match/score";
import { JobDetail } from "../../ui/JobDetail";
import { matchParts } from "../../ui/label";
import { useProfile } from "../../ui/profile";
import { SaveButton, useSaved } from "../../ui/SaveButton";
import { selectedPost } from "./selected";

function Selected({
  job,
  profile,
}: {
  job: JobPost;
  profile: Profile | null | undefined;
}) {
  const ids = useMemo(() => [job.id], [job.id]);
  const [saved, save] = useSaved(ids);
  return (
    <>
      <JobDetail
        job={job}
        match={
          profile
            ? matchParts(scoreJob(job, profile), profile.country)
            : undefined
        }
      />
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

  // undefined while the background has not answered; null when there is none
  const profile = useProfile();

  if (job === undefined) return null;
  const link = "block w-fit text-mist underline underline-offset-2";
  return (
    <main className="w-[360px] p-4 text-[13px] leading-snug">
      {job ? <Selected job={job} profile={profile} /> : <p>{t.noPost}</p>}
      <a
        className={`mt-4 ${link}`}
        href={browser.runtime.getURL("/dashboard.html")}
        target="_blank"
        rel="noreferrer"
      >
        {t.openBoard}
      </a>
      {profile !== undefined && (
        <a
          className={`mt-1 ${link}`}
          href={browser.runtime.getURL("/options.html")}
          target="_blank"
          rel="noreferrer"
        >
          {profile ? t.editProfile : t.noProfile}
        </a>
      )}
    </main>
  );
}
