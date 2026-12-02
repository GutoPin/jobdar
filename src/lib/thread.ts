import type { Match } from "../match/score";
import { plain } from "./board";

export const GOOD = 70;
export const SHOW = ["all", "possible", "accepts", "good"] as const;

export interface View {
  show: (typeof SHOW)[number];
  fresh: boolean;
  dismissed: boolean;
}

export const NO_VIEW: View = { show: "all", fresh: false, dismissed: false };

export interface ThreadPost {
  text: string;
  match?: Match | undefined;
  fresh: boolean;
  dismissed: boolean;
}

function fits(match: Match, show: View["show"]): boolean {
  if (show === "all") return true;
  if (show === "good") return match.score >= GOOD;
  const about = match.reasons.filter(
    (reason) => reason.about === "location" || reason.about === "remote",
  );
  if (about.some((reason) => reason.fit === "no")) return false;
  return (
    show === "possible" ||
    about.some((reason) => reason.about === "location" && reason.fit === "yes")
  );
}

export function shows(post: ThreadPost, view: View, query: string): boolean {
  return (
    (view.dismissed || !post.dismissed) &&
    (!view.fresh || post.fresh) &&
    (!post.match || fits(post.match, view.show)) &&
    plain(post.text).includes(plain(query.trim()))
  );
}
