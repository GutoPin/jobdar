import { Fragment } from "react";
import type { JobPost } from "../lib/model";
import { t } from "../lib/strings";
import { detailRows, type MatchParts } from "./label";

/** Every field of one post, spelled out. */
export function JobDetail({
  job,
  match,
}: {
  job: JobPost;
  match?: MatchParts | undefined;
}) {
  return (
    <article>
      <header className="border-l-2 border-ink pl-2">
        <h1 className="text-lg leading-tight font-semibold">
          {job.company ?? job.title ?? t.noTitle}
        </h1>
        {job.company && job.title && <p className="text-mist">{job.title}</p>}
      </header>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
        {detailRows(job, match).map(([name, value]) => (
          <Fragment key={name}>
            <dt className="text-mist">{name}</dt>
            <dd className={value === t.notStated ? "text-mist" : "font-medium"}>
              {value}
            </dd>
          </Fragment>
        ))}
      </dl>
    </article>
  );
}
