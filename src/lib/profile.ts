import { extractStack, TECH_NAMES } from "../extract/stack";
import type { Profile, Salary } from "./model";

const BY_NAME = new Map(TECH_NAMES.map((name) => [name.toLowerCase(), name]));

export interface ProfileForm {
  stack: string;
  country: string;
  timezone: string;
  remoteOnly: boolean;
  relocate: boolean;
  amount: string;
  currency: string;
  period: Salary["period"];
}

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
    relocate: profile?.relocate ?? false,
    amount: salary?.min === undefined ? "" : String(salary.min),
    currency: salary?.currency ?? "USD",
    period: salary?.period ?? "year",
  };
}

export function fromForm(form: ProfileForm): {
  profile: Profile;
  unknown: string[];
} {
  const stack = new Set<string>();
  const unknown: string[] = [];
  for (const typed of form.stack.split(/[,\n]/)) {
    const word = typed.trim();
    // try other cases: go, ts, r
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
      ...(form.relocate && { relocate: true }),
    },
    unknown,
  };
}
