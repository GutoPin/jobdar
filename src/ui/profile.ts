import { useEffect, useState } from "react";
import type { Profile } from "../lib/model";
import { sendProfile } from "../lib/send";

export function useProfile(): Profile | null | undefined {
  const [profile, setProfile] = useState<Profile | null>();
  useEffect(() => {
    sendProfile().then(setProfile, () => {});
  }, []);
  return profile;
}
