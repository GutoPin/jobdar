import { useEffect, useState } from "react";
import type { Profile } from "../lib/model";
import { sendProfile } from "../lib/send";

/** The user's profile: undefined until the answer comes, null if there is none. */
export function useProfile(): Profile | null | undefined {
  const [profile, setProfile] = useState<Profile | null>();
  useEffect(() => {
    // if this fails the labels just show no score
    sendProfile().then(setProfile, () => {});
  }, []);
  return profile;
}
