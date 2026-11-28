import { useEffect, useState } from "react";
import { sendAi } from "../lib/send";
import { t } from "../lib/strings";

/** Whether the user has switched the AI on. False until the answer comes. */
export function useAi(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    // if this fails the labels just offer nothing
    sendAi().then(setOn, () => {});
  }, []);
  return on;
}

type Failure = keyof typeof t.ai.failed;

/**
 * Asks the AI about one post, when pressed and never before. After a failure
 * it says which, and pressing it tries again.
 */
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
