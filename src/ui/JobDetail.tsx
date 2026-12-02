import { Fragment } from "react";
import type { JobPost } from "../lib/model";
import { t } from "../lib/strings";
import { detailRows, type MatchParts, type Tone } from "./label";

const TEXT: Record<Tone, string> = { open: "text-sea", closed: "text-brick" };
const BAR: Record<Tone, string> = {
  open: "border-sea",
  closed: "border-brick",
};

export function JobDetail({
  job,
  match,
}: {
  job: JobPost;
  match?: MatchParts | undefined;
}) {
  const bar = match?.tone ? BAR[match.tone] : "border-ink";
  return (
    <article>
      <header className={`border-l-4 pl-3 ${bar}`}>
        <h1 className="text-lg leading-tight font-semibold">
          {job.company ?? job.title ?? t.noTitle}
        </h1>
        {job.company && job.title && <p className="text-mist">{job.title}</p>}
        {match && (
          <section aria-label={t.score} className="mt-3 flex gap-4">
            <p className={match.tone && TEXT[match.tone]}>
              <span className="block text-4xl leading-none font-semibold">
                {match.score}
              </span>
              <span className="text-mist">{t.outOf}</span>
            </p>
            <ul>
              {match.reasons.map(({ text, tone, hint }) => (
                <li
                  key={text}
                  title={hint}
                  className={tone ? TEXT[tone] : "text-mist"}
                >
                  {text}
                </li>
              ))}
            </ul>
          </section>
        )}
      </header>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 pl-4">
        {detailRows(job).map(([name, value]) => (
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
