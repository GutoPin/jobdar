import { useEffect, useState } from "react";
import { sendAi } from "../lib/send";
import { t } from "../lib/strings";

export function useAi(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    sendAi().then(setOn, () => {});
  }, []);
  return on;
}

type Failure = keyof typeof t.ai.failed;

export function AiButton({ onFill }: { onFill: () => Promise<void> }) {
  const [state, setState] = useState<"busy" | Failure>();
  return (
    <button
      type="button"
      className="ai"
      disabled={state === "busy"}
      onClick={() => {
        setState("busy");
        onFill().then(
          () => setState(undefined),
          (error: Error) =>
            setState(
              error.message in t.ai.failed ? (error.message as Failure) : "api",
            ),
        );
      }}
    >
      {state === undefined
        ? t.ai.fill
        : state === "busy"
          ? t.ai.busy
          : t.ai.failed[state]}
    </button>
  );
}
