// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { readPage } from "../../src/adapters/page";

const NOW = "2026-12-02T12:00:00.000Z";
const read = (html: string, url = "https://acme.example/careers/1") =>
  readPage({ html, url }, NOW);
const posting = (data: object, body = "") =>
  `<script type="application/ld+json">${JSON.stringify({
    "@type": "JobPosting",
    title: "Backend Engineer",
    hiringOrganization: { name: "Acme" },
    description: "<p>We use Go and PostgreSQL.</p>",
    ...data,
  })}</script><h1>Backend Engineer</h1>${body}`;

describe("readPage", () => {
  it("reads what a page tells search engines", () => {
    expect(
      read(
        posting({
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: [
            { "@type": "Country", name: "PE" },
            { "@type": "Country", name: "Colombia" },
          ],
          baseSalary: {
            currency: "USD",
            value: { minValue: 60000, maxValue: 90000, unitText: "YEAR" },
          },
        }),
      ),
    ).toMatchObject({
      source: "acme.example",
      company: "Acme",
      title: "Backend Engineer",
      stack: ["Go", "PostgreSQL"],
      remote: "remote",
      locations: ["Peru", "Colombia"],
      acceptsLatam: true,
      salary: { min: 60000, max: 90000, currency: "USD", period: "year" },
    });
  });

  it("takes the office from the posting", () => {
    expect(
      read(
        posting({
          description: "<p>Hybrid role. We use Go.</p>",
          jobLocation: {
            address: { addressLocality: "Lyon", addressCountry: "FR" },
          },
        }),
      ),
    ).toMatchObject({ remote: "hybrid", locations: ["France"] });
  });

  it("survives a posting with odd fields", () => {
    expect(
      read(
        posting({
          jobLocation: [null, "Lima", { address: 3 }],
          applicantLocationRequirements: "x",
          baseSalary: { value: "a lot" },
          hiringOrganization: "Acme",
        }),
      ),
    ).toMatchObject({ title: "Backend Engineer", stack: ["Go", "PostgreSQL"] });
  });

  it("reads a plain job page", () => {
    expect(
      read(
        "<main><h1>Dev</h1><p>Remote (LATAM). We use React. $4,000 - $5,000 per month</p></main>",
      ),
    ).toMatchObject({ title: "Dev", remote: "remote", stack: ["React"] });
  });

  it("does not take any page for a job", () => {
    expect(
      read("<main><h1>News</h1><p>A cat was found.</p></main>"),
    ).toBeNull();
    expect(
      read("<main><h1>React 20</h1><p>React is out.</p></main>"),
    ).toBeNull();
    expect(read("")).toBeNull();
  });

  it("keeps the part of the address that names the job, without the tracking", () => {
    const url =
      "https://acme.example/jobs?gh_jid=7&utm_source=x&gh_src=y&ref=z#apply";
    expect(read(posting({}), url)?.url).toBe(
      "https://acme.example/jobs?gh_jid=7",
    );
  });

  it("only reads web pages, and not LinkedIn", () => {
    expect(read(posting({}), "file:///home/me/job.html")).toBeNull();
    expect(
      read(posting({}), "https://www.linkedin.com/jobs/view/1"),
    ).toBeNull();
    expect(read(posting({}), "https://notlinkedin.com/jobs/1")).not.toBeNull();
  });
});
