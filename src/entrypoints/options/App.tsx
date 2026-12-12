import { type FormEvent, useEffect, useId, useState } from "react";
import { CURRENCIES } from "../../extract/salary";
import type { Salary } from "../../lib/model";
import { fromForm, type ProfileForm, toForm } from "../../lib/profile";
import { ProfileSchema } from "../../lib/schema";
import { t } from "../../lib/strings";
import { COUNTRIES } from "../../match/score";
import { getProfile, saveProfile } from "../../storage/db";
import { AiForm } from "./AiForm";

const PERIODS: Salary["period"][] = ["year", "month", "hour"];
const field = "rounded-sm border border-line bg-white px-2 py-1.5 text-ink";
const hint = "text-mist";

export function App() {
  const [form, setForm] = useState<ProfileForm>();
  const [state, setState] = useState<
    "saved" | "failed" | "badZone" | "loadFailed"
  >();
  const zones = useId();
  const heading = useId();

  useEffect(() => {
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    getProfile().then(
      (profile) => setForm(toForm(profile, here)),
      () => setState("loadFailed"),
    );
  }, []);

  if (state === "loadFailed") {
    return <p className="p-6 text-brick">{t.profile.loadFailed}</p>;
  }
  if (!form) return null;

  const set = (change: Partial<ProfileForm>) => {
    setForm({ ...form, ...change });
    setState(undefined);
  };
  const { profile, unknown } = fromForm(form);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const checked = ProfileSchema.safeParse(profile);
    if (!checked.success) {
      const zone = checked.error.issues.some(
        ({ path }) => path[0] === "timezone",
      );
      return setState(zone ? "badZone" : "failed");
    }
    saveProfile(checked.data).then(
      () => setState("saved"),
      () => setState("failed"),
    );
  };

  return (
    <div className="min-h-screen bg-paper p-6 text-sm">
      <form
        className="grid max-w-xl gap-5"
        aria-labelledby={heading}
        onSubmit={submit}
      >
        <header>
          <h1
            id={heading}
            className="border-l-2 border-ink pl-2 text-xl font-semibold"
          >
            {t.profile.title}
          </h1>
          <p className={`mt-2 ${hint}`}>{t.profile.intro}</p>
        </header>

        <label className="grid gap-1">
          <span className="font-semibold">{t.profile.stack}</span>
          <textarea
            className={field}
            rows={3}
            value={form.stack}
            onChange={(event) => set({ stack: event.target.value })}
          />
          <span className={hint}>
            {profile.stack.length > 0
              ? t.profile.known(profile.stack.join(", "))
              : t.profile.stackHint}
          </span>
          {unknown.length > 0 && (
            <span className="text-brick">
              {t.profile.unknown(unknown.join(", "))}
            </span>
          )}
        </label>

        <label className="grid gap-1">
          <span className="font-semibold">{t.profile.country}</span>
          <select
            className={`${field} w-fit`}
            required
            value={form.country}
            onChange={(event) => set({ country: event.target.value })}
          >
            <option value="">{t.profile.chooseCountry}</option>
            {COUNTRIES.map((country) => ({ country, name: t.place(country) }))
              .sort((a, b) => a.name.localeCompare(b.name, t.lang))
              .map(({ country, name }) => (
                <option key={country} value={country}>
                  {name}
                </option>
              ))}
          </select>
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.remoteOnly}
            onChange={(event) => set({ remoteOnly: event.target.checked })}
          />
          {t.profile.remoteOnly}
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.relocate}
            onChange={(event) => set({ relocate: event.target.checked })}
          />
          {t.profile.relocate}
        </label>

        <fieldset className="grid gap-1">
          <legend className="font-semibold">{t.profile.salary}</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            <label className={`grid gap-1 ${hint}`}>
              {t.profile.amount}
              <input
                className={`${field} w-32`}
                type="number"
                min="0"
                step="any"
                value={form.amount}
                onChange={(event) => set({ amount: event.target.value })}
              />
            </label>
            <label className={`grid gap-1 ${hint}`}>
              {t.profile.currency}
              <select
                className={field}
                value={form.currency}
                onChange={(event) => set({ currency: event.target.value })}
              >
                {CURRENCIES.map((code) => (
                  <option key={code}>{code}</option>
                ))}
              </select>
            </label>
            <label className={`grid gap-1 ${hint}`}>
              {t.profile.period}
              <select
                className={field}
                value={form.period}
                onChange={(event) =>
                  set({ period: event.target.value as Salary["period"] })
                }
              >
                {PERIODS.map((period) => (
                  <option key={period} value={period}>
                    {t.period[period]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className={hint}>{t.profile.salaryHint}</p>
        </fieldset>

        <label className="grid gap-1">
          <span className="font-semibold">{t.profile.timezone}</span>
          <input
            className={`${field} w-72`}
            required
            list={zones}
            value={form.timezone}
            onChange={(event) => set({ timezone: event.target.value })}
          />
          <datalist id={zones}>
            {Intl.supportedValuesOf("timeZone").map((zone) => (
              <option key={zone} value={zone} />
            ))}
          </datalist>
          <span className={hint}>{t.profile.timezoneHint}</span>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            className="rounded-sm bg-ink px-3 py-1.5 font-semibold text-white"
            type="submit"
          >
            {t.profile.save}
          </button>
          <p
            role="status"
            className={state === "saved" ? "text-sea" : "text-brick"}
          >
            {state === "saved" && t.profile.saved}
            {state === "failed" && t.profile.failed}
            {state === "badZone" && t.profile.badZone}
          </p>
        </div>
      </form>
      <AiForm />
    </div>
  );
}
