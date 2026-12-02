import { t } from "../lib/strings";
import { SHOW, type View } from "../lib/thread";

export function ThreadBar({
  view,
  onView,
  query,
  onQuery,
  country,
  shown,
  total,
  fresh,
  dismissed,
}: {
  view: View;
  onView: (view: View) => void;
  query: string;
  onQuery: (query: string) => void;
  country: string | undefined;
  shown: number;
  total: number;
  fresh: number;
  dismissed: number;
}) {
  return (
    <section className="bar" aria-label={t.thread.name}>
      <label>
        {t.thread.show}
        <select
          value={country ? view.show : "all"}
          disabled={!country}
          title={country ? undefined : t.thread.noProfile}
          onChange={(event) =>
            onView({ ...view, show: event.target.value as View["show"] })
          }
        >
          {SHOW.map((show) => (
            <option key={show} value={show}>
              {show === "accepts"
                ? t.thread.showing.accepts(t.place(country ?? ""))
                : t.thread.showing[show]}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t.thread.search}
        <input
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={view.fresh}
          onChange={(event) => onView({ ...view, fresh: event.target.checked })}
        />
        {t.thread.fresh(fresh)}
      </label>
      <label>
        <input
          type="checkbox"
          checked={view.dismissed}
          onChange={(event) =>
            onView({ ...view, dismissed: event.target.checked })
          }
        />
        {t.thread.dismissed(dismissed)}
      </label>
      <output className="count">{t.thread.count(shown, total)}</output>
      {!country && <p>{t.thread.noProfile}</p>}
    </section>
  );
}
