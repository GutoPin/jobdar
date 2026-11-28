import type { PostFixture } from "./posts";

/**
 * One real job page per site, saved from a browser after it finished drawing,
 * with scripts, styles and images removed and the company renamed. As with the
 * Hacker News posts, each expected value was written by reading the page
 * before the adapter and the extractors ran on it.
 */
export interface SiteFixture extends Omit<PostFixture, "file"> {
  /** address the page is served at in tests, with nothing after the path */
  url: string;
  company: string;
  title: string;
  /** the header line the adapter builds from the page's own fields */
  firstLine: string;
}

export const GREENHOUSE: SiteFixture = {
  url: "https://job-boards.greenhouse.io/harborline/jobs/4000001",
  company: "Harborline",
  title: "Backend Engineer, Harborline Orbit",
  firstLine:
    "Harborline | Backend Engineer, Harborline Orbit | Remote, Canada; Remote, United States",
  expected: {
    stack: [
      "Rust",
      "ClickHouse",
      "NATS",
      "Rails",
      "Ruby",
      "Kafka",
      "Go",
      "TypeScript",
      "Vue",
    ],
    salary: {
      min: 115200,
      max: 162000,
      currency: "USD",
      period: "year",
      raw: "$115,200 - $162,000 USD",
    },
    remote: "remote",
    locations: ["Canada", "US"],
    acceptsLatam: false,
  },
};

export const LEVER: SiteFixture = {
  url: "https://jobs.lever.co/tunewell/00000000-0000-4000-8000-000000000001",
  company: "Tunewell",
  title: "Backend Engineer - Data Infrastructure",
  firstLine:
    "Tunewell | Backend Engineer - Data Infrastructure | New York, NY / Toronto | Engineering – Platform | Permanent | Remote",
  expected: {
    stack: [
      "Java",
      "Druid",
      "ClickHouse",
      "Pinot",
      "BigQuery",
      "Snowflake",
      "Kubernetes",
      "Terraform",
      "GCP",
      "AWS",
    ],
    salary: {
      min: 132948,
      max: 189927,
      currency: "USD",
      period: "year",
      raw: "132,948.00–189,927.00 USD",
    },
    // the page's own field says Remote; the body asks for some days in person
    remote: "remote",
    // New York and Toronto are cities, and the extractor knows countries only
    locations: [],
    acceptsLatam: "unknown",
  },
  notInDictionary: ["Druid", "Pinot"],
};

export const ASHBY: SiteFixture = {
  url: "https://jobs.ashbyhq.com/lakebed/00000000-0000-4000-8000-000000000002",
  company: "Lakebed",
  title: "AI Platform Engineer",
  firstLine:
    "Lakebed | AI Platform Engineer | Remote, Global | Full time | Business Operations",
  expected: {
    stack: ["PostgreSQL", "Python", "GCP"],
    // "$1B raised" and "$500M Series F" are funding
    salary: undefined,
    remote: "remote",
    locations: ["Worldwide"],
    acceptsLatam: true,
  },
};
