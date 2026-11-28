import type { JobPost } from "../../src/lib/model";

/**
 * Real posts from a Hacker News "Who is hiring?" thread, with company names,
 * people, emails and links replaced. The expected values were written by
 * reading each post, before the extractors ran on it.
 */
export interface PostFixture {
  file: string;
  expected: Pick<JobPost, "stack" | "salary" | "remote" | "locations"> &
    Partial<Pick<JobPost, "timezone" | "visa">> & {
      acceptsLatam: boolean | "unknown";
    };
  /**
   * Technologies a reader finds in the post that the dictionary does not
   * list. They stay in `expected.stack` so the miss is on record.
   */
  notInDictionary?: string[];
}

export const POSTS: PostFixture[] = [
  {
    file: "01-devops-worldwide-eur-monthly",
    expected: {
      stack: [
        "Elasticsearch",
        "ClickHouse",
        "Ansible",
        "OpenTofu",
        "Docker",
        "Grafana",
        "GitHub Actions",
        "TypeScript",
      ],
      salary: {
        min: 5000,
        max: 5000,
        currency: "EUR",
        period: "month",
        raw: "€5,000/month",
      },
      remote: "remote",
      locations: ["Worldwide"],
      acceptsLatam: true,
    },
  },
  {
    file: "02-engineer-canada-usd-hourly",
    expected: {
      stack: ["Linux", "Django", "Python", "Node.js", "React", "Vite"],
      salary: {
        min: 55,
        max: 75,
        currency: "USD",
        period: "hour",
        raw: "$55 - $75/hr",
      },
      remote: "remote",
      locations: ["Canada"],
      acceptsLatam: false,
    },
  },
  {
    file: "03-product-engineer-europe-funding",
    expected: {
      stack: [],
      salary: {
        min: 80000,
        max: 110000,
        currency: "EUR",
        period: "year",
        raw: "€80k–110k",
      },
      remote: "remote",
      locations: ["Europe"],
      acceptsLatam: false,
    },
  },
  {
    file: "04-founding-engineer-onsite-visa",
    expected: {
      stack: [],
      salary: {
        min: 100000,
        max: 140000,
        currency: "EUR",
        period: "year",
        raw: "€100–140k",
      },
      remote: "onsite",
      // Berlin is a city, and the extractor knows countries and regions only
      locations: [],
      visa: true,
      acceptsLatam: "unknown",
    },
  },
  {
    file: "05-developer-hybrid-signing-bonus",
    expected: {
      stack: ["Python", "PostgreSQL", "JavaScript", "SQL"],
      // the only amount is a signing bonus
      salary: undefined,
      remote: "hybrid",
      locations: ["Belgium"],
      visa: true,
      acceptsLatam: false,
    },
  },
  {
    file: "06-fullstack-remote-us-only",
    expected: {
      stack: ["TypeScript", "React", "Next.js"],
      salary: {
        min: 180000,
        max: 200000,
        currency: "USD",
        period: "year",
        raw: "$180k–$200k",
      },
      remote: "remote",
      locations: ["US"],
      acceptsLatam: false,
    },
  },
  {
    file: "07-ai-engineer-us-brazil-eu-no-visa",
    expected: {
      stack: [],
      salary: undefined,
      remote: "remote",
      locations: ["US", "Brazil", "EU"],
      visa: false,
      acceptsLatam: true,
    },
  },
  {
    file: "08-devops-latam-and-eu",
    expected: {
      stack: [
        "AWS",
        "Terraform",
        "Kubernetes",
        "GitHub Actions",
        "Flux",
        "Grafana",
        "Prometheus",
        "Alertmanager",
        "Jaeger",
        "OpenTelemetry",
        "Cloudflare",
        "PostgreSQL",
        "Trino",
        "Angular",
        "JavaScript",
        "CSS",
      ],
      salary: undefined,
      remote: "remote",
      locations: ["LATAM", "EU"],
      acceptsLatam: true,
    },
    notInDictionary: ["Flux", "Alertmanager", "Jaeger", "Trino"],
  },
  {
    file: "09-data-americas-only",
    expected: {
      stack: [],
      salary: undefined,
      remote: "remote",
      locations: ["Americas"],
      acceptsLatam: true,
    },
  },
  {
    file: "10-lead-engineer-onsite-usd-range",
    expected: {
      stack: [
        "React",
        "Angular",
        "Java",
        "Spring",
        "Python",
        "Oracle",
        "Snowflake",
        "Databricks",
      ],
      salary: {
        min: 156750,
        max: 215000,
        currency: "USD",
        period: "year",
        raw: "$156,750 - $215,000",
      },
      remote: "onsite",
      // "Jersey City, NJ" names a city and a state, not a country
      locations: [],
      acceptsLatam: "unknown",
    },
  },
  {
    file: "11-fullstack-onsite-funding-only",
    expected: {
      stack: [],
      // $125M raised and a $1B valuation are not pay
      salary: undefined,
      remote: "onsite",
      locations: ["US"],
      acceptsLatam: false,
    },
  },
  {
    file: "12-ml-engineer-hybrid-chf-monthly",
    expected: {
      stack: [
        "Python",
        "PyTorch",
        "TensorFlow",
        "JAX",
        "scikit-learn",
        "Git",
        "GitLab",
      ],
      salary: {
        min: 9236,
        currency: "CHF",
        period: "month",
        raw: "From CHF 9,236/month",
      },
      remote: "hybrid",
      locations: ["Switzerland"],
      acceptsLatam: false,
    },
  },
  {
    file: "13-staff-engineer-worldwide-berlin-overlap",
    expected: {
      stack: [
        "Terraform",
        "Rust",
        "Go",
        "PostgreSQL",
        "React",
        "TypeScript",
        "AWS",
        "GCP",
      ],
      salary: {
        min: 120000,
        max: 200000,
        currency: "EUR",
        period: "year",
        raw: "€120k-€200k",
      },
      remote: "remote",
      locations: ["Worldwide"],
      timezone: "Berlin timezone",
      visa: false,
      acceptsLatam: true,
    },
  },
  {
    file: "14-backend-us-canada-pacific-hours",
    expected: {
      stack: [
        "Java",
        "Spring",
        "Python",
        "AWS",
        "MySQL",
        "Ansible",
        "Jenkins",
        "ELK",
        "Graphite",
        "Docker",
        "Groovy",
        "MQTT",
      ],
      salary: undefined,
      remote: "remote",
      locations: ["US", "Canada"],
      timezone: "Pacific Time",
      acceptsLatam: false,
    },
    notInDictionary: ["ELK", "Graphite", "MQTT"],
  },
  {
    file: "15-product-engineer-anywhere-est-hourly",
    expected: {
      stack: ["Python", "TypeScript", "SQL", "Django", "React", "Next.js"],
      salary: {
        min: 23,
        max: 34,
        currency: "USD",
        period: "hour",
        raw: "$23-34/hr",
      },
      remote: "remote",
      locations: ["Worldwide"],
      timezone: "EST",
      acceptsLatam: true,
    },
  },
];
