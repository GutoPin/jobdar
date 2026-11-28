import { useEffect, useState } from "react";
import type { JobPost } from "../lib/model";
import { sendSave, sendSaved } from "../lib/send";
import { t } from "../lib/strings";

/** Which of these posts are saved, and a function that saves one. */
export function useSaved(ids: string[]) {
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    // if this fails the buttons just say "Guardar"; saving again is harmless
    sendSaved(ids).then(
      (found) => setSaved(new Set(found)),
      () => {},
    );
  }, [ids]);

  const save = async (job: JobPost) => {
    await sendSave(job);
    setSaved((before) => new Set(before).add(job.id));
  };
  return [saved, save] as const;
}

export function SaveButton({
  saved,
  onSave,
  className = "save",
}: {
  saved: boolean;
  onSave: () => Promise<void>;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      className={className}
      aria-pressed={saved}
      onClick={() =>
        onSave().then(
          () => setFailed(false),
          () => setFailed(true),
        )
      }
    >
      {failed ? t.saveFailed : saved ? t.saved : t.save}
    </button>
  );
}
