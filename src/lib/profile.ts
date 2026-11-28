import { extractStack, TECH_NAMES } from "../extract/stack";
import type { Profile, Salary } from "./model";

const BY_NAME = new Map(TECH_NAMES.map((name) => [name.toLowerCase(), name]));

/** The profile as the form holds it: every field a text or a tick. */
export interface ProfileForm {
  /** technologies as typed, separated by commas or lines */
  stack: string;
  country: string;
  timezone: string;
  remoteOnly: boolean;
  /** minimum salary; empty for none */
  amount: string;
  currency: string;
  period: Salary["period"];
}

/** What the form shows: the saved profile, or an empty one in this time zone. */
export function toForm(
  profile: Profile | undefined,
  timezone: string,
): ProfileForm {
  const salary = profile?.minSalary;
  return {
    stack: profile?.stack.join(", ") ?? "",
    country: profile?.country ?? "",
    timezone: profile?.timezone ?? timezone,
    remoteOnly: profile?.remoteOnly ?? false,
    amount: salary?.min === undefined ? "" : String(salary.min),
    currency: salary?.currency ?? "USD",
    period: salary?.period ?? "year",
  };
}

/**
 * The profile a form describes. Technologies are read with the same
 * dictionary the posts are read with, so "ts" and "TypeScript" are one name
 * and a match is possible; `unknown` lists what the dictionary does not have.
 */
export function fromForm(form: ProfileForm): {
  profile: Profile;
  unknown: string[];
} {
  const stack = new Set<string>();
  const unknown: string[] = [];
  for (const typed of form.stack.split(/[,\n]/)) {
    const word = typed.trim();
    // In a post a short name counts only in its own case or inside a list
    // ("Go", "TS", "R"), so that "go" stays a verb. Here every word is a
    // technology: its name in any case, or else an alias in any case.
    const names = BY_NAME.has(word.toLowerCase())
      ? [BY_NAME.get(word.toLowerCase()) ?? ""]
      : ([
          word,
          word.replace(/^./, (first) => first.toUpperCase()),
          word.toUpperCase(),
        ]
          .map(extractStack)
          .find((found) => found.length > 0) ?? []);
    for (const name of names) stack.add(name);
    if (names.length === 0 && word) unknown.push(word);
  }

  const amount = Number(form.amount);
  return {
    profile: {
      stack: [...stack],
      ...(form.amount.trim() &&
        amount > 0 && {
          minSalary: {
            min: amount,
            currency: form.currency,
            period: form.period,
            raw: `${amount} ${form.currency}`,
          },
        }),
      country: form.country,
      timezone: form.timezone.trim(),
      remoteOnly: form.remoteOnly,
    },
    unknown,
  };
}
