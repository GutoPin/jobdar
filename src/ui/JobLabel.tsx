import { Fragment, type ReactNode } from "react";
import type { JobPost } from "../lib/model";
import { t } from "../lib/strings";
import { labelParts, type MatchParts } from "./label";

const ai = (
  <small className="by-ai" title={t.ai.mark}>
    {t.ai.tag}
  </small>
);

export function JobLabel({
  job,
  match,
  children,
}: {
  job: JobPost;
  match?: MatchParts | undefined;
  children?: ReactNode;
}) {
  const parts = labelParts(job);
  return (
    <div className="jobdar" data-verdict={match?.tone}>
      {/* biome-ignore lint/a11y/useSemanticElements: fieldset styles */}
      <div
        className="strip"
        role="group"
        aria-label={t.labelName}
        data-scored={match ? "" : undefined}
      >
        {match && (
          <span
            className="score"
            data-tone={match.tone}
            title={`${t.score}: ${t.scoreOf(match.score)}`}
          >
            {match.score}
          </span>
        )}
        <span className="mode">
          {parts.ai.mode && ai}
          {parts.mode}
        </span>
        <span
          className="where"
          data-tone={parts.whereTone}
          title={[parts.where, parts.timezone].filter(Boolean).join(", ")}
        >
          {parts.ai.where && ai}
          {parts.where}
          {parts.timezone && <small>{parts.timezone}</small>}
        </span>
        <span className="salary" title={parts.salary}>
          {parts.ai.salary && ai}
          {parts.salary}
        </span>
        <span className="visa" data-tone={parts.visaTone}>
          {parts.visa}
        </span>
        <span className="stack" title={job.stack.join(", ")}>
          {parts.stack}
          {parts.more > 0 && <small>+{parts.more}</small>}
        </span>
        {children && <div className="actions">{children}</div>}
      </div>
      {match && (
        <p className="reasons">
          {match.reasons.map(({ text, tone, hint }, index) => (
            <Fragment key={text}>
              {index > 0 && ", "}
              <span data-tone={tone} title={hint}>
                {text}
              </span>
            </Fragment>
          ))}
        </p>
      )}
    </div>
  );
}
