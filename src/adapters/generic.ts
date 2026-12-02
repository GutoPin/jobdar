import { blockText, clean, NOT_LABEL, withHeader } from "./text";
import type { FoundPost } from "./types";

const text = (value: unknown) =>
  typeof value === "string" ? clean(value) : undefined;

export function jobPosting(doc: Document): Record<string, unknown> | undefined {
  for (const script of doc.querySelectorAll(
    'script[type="application/ld+json"]',
  )) {
    try {
      const data = JSON.parse(script.textContent ?? "");
      const found = [data, ...(data?.["@graph"] ?? [])]
        .flat()
        .find((item) => item?.["@type"] === "JobPosting");
      if (found) return found;
    } catch {
      // not json, skip
    }
  }
}

const REGION = new Intl.DisplayNames("en", { type: "region" });

type Loose = Record<string, unknown> | undefined | null;
const list = (value: unknown) => [value].flat() as Loose[];

function country(value: unknown): string | undefined {
  const name = text((value as Loose)?.name) ?? text(value);
  return name && /^[A-Z]{2}$/.test(name) ? REGION.of(name) : name;
}

function whereOf(posting: Record<string, unknown>): string | undefined {
  const limits = list(posting.applicantLocationRequirements)
    .map(country)
    .filter(Boolean)
    .join(", ");
  if (posting.jobLocationType === "TELECOMMUTE") {
    return limits ? `Remote (${limits})` : "Remote";
  }
  const offices = list(posting.jobLocation).map((place) => {
    const address = place?.address as Loose;
    return [text(address?.addressLocality), country(address?.addressCountry)]
      .filter(Boolean)
      .join(", ");
  });
  return offices.filter(Boolean).join(" / ");
}

function payOf(posting: Record<string, unknown>): string | undefined {
  const pay = posting.baseSalary as Loose;
  const value = pay?.value as Loose;
  const low = Number(value?.minValue ?? value?.value);
  const high = Number(value?.maxValue ?? value?.value);
  const unit = text(value?.unitText)?.toLowerCase();
  if (!(low > 0 && high > 0) || !text(pay?.currency) || !unit) return undefined;
  return `${pay?.currency} ${low} - ${pay?.currency} ${high} per ${unit}`;
}

export const generic = {
  posts(doc: Document, url: URL): FoundPost[] {
    const link = url.origin + url.pathname.replace(/\/$/, "");
    const heading = doc.querySelector("h1");
    const main = doc.querySelector("main, [role=main], article") ?? doc.body;
    const element = heading ?? main?.querySelector(`:scope > ${NOT_LABEL}`);
    if (!main || !element) return [];

    const posting = jobPosting(doc);
    const described = posting && text(posting.description);
    if (posting && described) {
      const body = blockText(
        new DOMParser().parseFromString(described, "text/html").body,
      );
      const title = text(posting.title) ?? clean(heading?.textContent);
      const company = text(
        (posting.hiringOrganization as { name?: unknown } | undefined)?.name,
      );
      return [
        {
          element,
          text: withHeader(
            [company, title, whereOf(posting), payOf(posting)],
            body,
          ),
          url: link,
          ...(company && { company }),
          ...(title && { title }),
        },
      ];
    }

    const body = blockText(main);
    if (!body) return [];
    const title = clean(heading?.textContent) ?? clean(doc.title);
    return [
      {
        element,
        text: withHeader([title], body),
        url: link,
        ...(title && { title }),
      },
    ];
  },
};
