import { type FormEvent, useEffect, useId, useState } from "react";
import type { AiSettings } from "../../lib/ai";
import { askConsent } from "../../lib/consent";
import { t } from "../../lib/strings";
import { getAi, saveAi } from "../../storage/db";

const field = "rounded-sm border border-line bg-white px-2 py-1.5 text-ink";

/** Switches the AI on or off and keeps the user's key. Off until they say so. */
export function AiForm() {
  const [settings, setSettings] = useState<AiSettings>();
  const [state, setState] = useState<"saved" | "failed" | "refused">();
  const heading = useId();

  useEffect(() => {
    getAi().then(
      (saved) => setSettings(saved ?? { enabled: false, apiKey: "" }),
      () => setState("failed"),
    );
  }, []);

  if (!settings) return null;
  const set = (change: Partial<AiSettings>) => {
    setSettings({ ...settings, ...change });
    setState(undefined);
  };

  const save = async () => {
    // the first thing in the click: the browser refuses to ask after a wait
    if (settings.enabled && !(await askConsent())) {
      setState("refused");
      return;
    }
    await saveAi({ ...settings, apiKey: settings.apiKey.trim() });
    setState("saved");
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save().catch(() => setState("failed"));
  };

  return (
    <form
      className="mt-10 grid max-w-xl gap-4 border-t border-line pt-6"
      aria-labelledby={heading}
      onSubmit={submit}
    >
      <header>
        <h2 id={heading} className="text-lg font-semibold">
          {t.ai.title}
        </h2>
        <p className="mt-2 text-mist">{t.ai.intro}</p>
        <p className="mt-2 text-mist">{t.ai.sends}</p>
      </header>

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={settings.enabled}
          onChange={(event) => set({ enabled: event.target.checked })}
        />
        {t.ai.enable}
      </label>

      <label className="grid gap-1">
        <span className="font-semibold">{t.ai.key}</span>
        <input
          className={`${field} w-96 max-w-full`}
          type="password"
          autoComplete="off"
          spellCheck={false}
          // switched on without a key it could do nothing
          required={settings.enabled}
          value={settings.apiKey}
          onChange={(event) => set({ apiKey: event.target.value })}
        />
        <span className="text-mist">{t.ai.keyHint}</span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          className="rounded-sm bg-ink px-3 py-1.5 font-semibold text-white"
          type="submit"
        >
          {t.ai.save}
        </button>
        <p
          role="status"
          className={state === "saved" ? "text-sea" : "text-brick"}
        >
          {state === "saved" && t.ai.saved}
          {state === "failed" && t.ai.saveFailed}
          {state === "refused" && t.ai.refused}
        </p>
      </div>
    </form>
  );
}
