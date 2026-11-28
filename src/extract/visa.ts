const REFUSED =
  /\bno (?:visa|sponsorship)\b|\b(?:not|unable to|cannot|can't|can not|won't|don't|do not|does not|doesn't)(?: currently| be able to)? sponsor|\bwithout (?:visa )?sponsorship\b|\bsponsorship (?:is |are )?(?:not available|unavailable|not offered|not provided|not possible)|\bnot offer(?:ing)? (?:visa )?sponsorship\b|\bsin (?:patrocinio|visa)\b/i;

const OFFERED =
  /\bvisa (?:sponsorship|support|assistance|possible|available|provided|offered|help)\b|\bsponsor(?:s|ing)? (?:(?:your|work|the|h-?1b) )*visas?\b|\b(?:will|can|we|do) sponsor\b|\bh-?1b (?:sponsorship|transfers?)\b|\bpatrocinio de visa\b|(?:^|\|)[ \t]*visa[ \t]*(?:\+[^|\n]*)?(?=\||$)/im;

/**
 * Whether the post offers visa sponsorship. `undefined` means it does not say.
 * A refusal is checked first because it contains the words of an offer.
 */
export function extractVisa(text: string): boolean | undefined {
  if (REFUSED.test(text)) return false;
  if (OFFERED.test(text)) return true;
  return undefined;
}
