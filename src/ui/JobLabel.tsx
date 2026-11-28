import type { ReactNode } from "react";
import type { JobPost } from "../lib/model";
import { t } from "../lib/strings";
import { labelParts } from "./label";

/** One line with what matters in a post. Styled by `label.css`. */
export function JobLabel({
  job,
  children,
}: {
  job: JobPost;
  /** buttons that go at the end of the line */
  children?: ReactNode;
}) {
  const parts = labelParts(job);
  return (
    <div className="jobdar">
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own border and legend */}
      <div className="strip" role="group" aria-label={t.labelName}>
        <span className="mode">{parts.mode}</span>
        <span
          className="where"
          data-tone={parts.whereTone}
          title={[parts.where, parts.timezone].filter(Boolean).join(" · ")}
        >
          {parts.where}
          {parts.timezone && <small>{parts.timezone}</small>}
        </span>
        <span className="salary" title={parts.salary}>
          {parts.salary}
        </span>
        <span className="visa" data-tone={parts.visaTone}>
          {parts.visa}
        </span>
        <span className="stack" title={job.stack.join(", ")}>
          {parts.stack}
          {parts.more > 0 && <small>+{parts.more}</small>}
        </span>
        {children}
      </div>
    </div>
  );
}
