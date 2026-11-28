/**
 * Each row is a canonical name followed by its aliases.
 *
 *   "k8s"   matches in any casing
 *   "=TS"   matches in this exact casing only
 *   "~R"    exact casing, and only as an item of a list ("Python, R and SQL")
 *
 * The name itself matches in any casing unless one of its aliases restricts it.
 * Spaces and hyphens inside an alias are optional: "react native" also finds
 * "React-Native" and "ReactNative".
 */
const TECHS: string[][] = [
  // languages
  ["JavaScript", "=JS"],
  ["TypeScript", "=TS"],
  ["Python", "python3"],
  ["Java"],
  ["Go", "=Go", "~go", "golang"],
  ["Rust", "=Rust", "~rust", "rustlang"],
  ["C", "~C"],
  ["C++", "cpp"],
  ["C#", "csharp", "c sharp"],
  ["F#", "fsharp"],
  ["Ruby"],
  ["PHP"],
  ["Swift", "=Swift"],
  ["Kotlin"],
  ["Scala"],
  ["Elixir"],
  ["Erlang"],
  ["Haskell"],
  ["Clojure"],
  ["OCaml"],
  ["R", "~R"],
  ["Dart", "=Dart"],
  ["Lua", "=Lua"],
  ["Perl"],
  ["Julia", "~Julia"],
  ["Zig", "=Zig"],
  ["Elm", "~Elm"],
  ["Groovy"],
  ["Objective-C", "objc"],
  ["Solidity"],
  ["Bash", "=Bash", "~bash"],
  ["SQL"],
  ["MATLAB"],
  // frontend
  ["React", "=React", "~react", "react.js", "reactjs"],
  ["React Native"],
  ["Next.js", "nextjs", "~Next"],
  ["Vue", "=Vue", "vue.js", "vuejs"],
  ["Nuxt"],
  ["Angular", "angularjs"],
  ["Svelte"],
  ["SvelteKit"],
  ["SolidJS", "solid.js"],
  ["Remix", "=Remix"],
  ["Astro", "=Astro"],
  ["Redux"],
  ["Tailwind", "tailwind css"],
  ["HTML", "html5"],
  ["CSS", "css3"],
  ["Sass", "=Sass", "=SASS", "scss"],
  ["Webpack"],
  ["Vite", "=Vite", "~vite"],
  ["jQuery"],
  ["Ember", "=Ember", "ember.js"],
  ["Three.js", "threejs"],
  ["WebGL"],
  ["WebAssembly", "wasm"],
  ["HTMX"],
  ["Storybook"],
  ["Electron", "=Electron"],
  ["Tauri"],
  // backend
  ["Node.js", "node js", "=Node", "~node"],
  ["Deno", "=Deno"],
  ["Bun", "=Bun"],
  ["Express", "=Express", "express.js", "expressjs"],
  ["NestJS", "nest.js", "~Nest"],
  ["Fastify"],
  ["Django"],
  ["Flask", "=Flask", "~flask"],
  ["FastAPI"],
  ["Rails", "=Rails", "~rails", "ruby on rails", "=RoR"],
  ["Laravel"],
  ["Symfony"],
  ["Spring", "~Spring", "spring boot", "spring framework", "spring mvc"],
  [".NET", "dotnet", "asp.net", ".net core"],
  ["Phoenix", "~Phoenix"],
  ["Hibernate"],
  ["GraphQL"],
  ["gRPC"],
  ["tRPC"],
  ["Sidekiq"],
  ["Celery", "=Celery"],
  ["RabbitMQ"],
  ["Kafka", "apache kafka"],
  ["NATS", "=NATS"],
  ["WebSockets", "websocket"],
  ["WebRTC"],
  // databases
  ["PostgreSQL", "postgres"],
  ["MySQL"],
  ["MariaDB"],
  ["SQLite"],
  ["SQL Server", "mssql"],
  ["Oracle", "=Oracle"],
  ["MongoDB", "mongo"],
  ["Redis"],
  ["Memcached"],
  ["Elasticsearch", "elastic search"],
  ["OpenSearch"],
  ["Cassandra"],
  ["DynamoDB"],
  ["ClickHouse"],
  ["Snowflake", "=Snowflake"],
  ["BigQuery"],
  ["Redshift"],
  ["Databricks"],
  ["DuckDB"],
  ["Neo4j"],
  ["CockroachDB"],
  ["Supabase"],
  ["Firebase"],
  ["Prisma", "=Prisma"],
  // cloud and operations
  ["AWS", "amazon web services"],
  ["GCP", "google cloud", "google cloud platform"],
  ["Azure"],
  ["Docker", "docker compose"],
  ["Kubernetes", "k8s"],
  ["Terraform"],
  ["OpenTofu"],
  ["Pulumi"],
  ["Ansible"],
  ["Puppet", "=Puppet"],
  ["Helm", "=Helm"],
  ["ArgoCD", "argo cd"],
  ["Istio"],
  ["Jenkins"],
  ["GitHub Actions"],
  ["GitLab", "gitlab ci"],
  ["CircleCI"],
  ["Git"],
  ["Prometheus"],
  ["Grafana"],
  ["Datadog"],
  ["OpenTelemetry", "otel"],
  ["Nginx"],
  ["Linux"],
  ["Cloudflare"],
  ["Vercel"],
  ["Heroku"],
  // data and machine learning
  ["PyTorch"],
  ["TensorFlow"],
  ["JAX", "=JAX"],
  ["scikit-learn", "sklearn"],
  ["XGBoost"],
  ["Pandas"],
  ["NumPy"],
  ["Jupyter"],
  ["Spark", "=Spark", "apache spark", "pyspark"],
  ["Flink", "apache flink"],
  ["Hadoop"],
  ["Airflow"],
  ["dbt", "=dbt"],
  ["LangChain"],
  ["Hugging Face"],
  ["OpenCV"],
  ["CUDA"],
  ["Tableau"],
  ["Looker", "=Looker"],
  ["Power BI"],
  // mobile, games and tooling
  ["iOS"],
  ["Android"],
  ["Flutter"],
  ["SwiftUI"],
  ["UIKit"],
  ["Jetpack Compose"],
  ["Expo", "=Expo"],
  ["Xamarin"],
  ["Unity", "~Unity"],
  ["Unreal Engine", "=Unreal"],
  ["Godot"],
  ["Jest", "=Jest"],
  ["Vitest"],
  ["Playwright"],
  ["Cypress", "=Cypress"],
  ["Selenium"],
  ["pytest"],
  ["JUnit"],
  ["Figma"],
  ["Shopify"],
  ["Salesforce"],
  ["WordPress"],
  ["Ethereum"],
];

export const TECH_NAMES: string[] = TECHS.map(([name = ""]) => name);

/** Words that turn the match into something else when they follow it. */
const NOT_WHEN_FOLLOWED_BY: Record<string, RegExp> = {
  Go: /^[- ](?:to|ahead|live|beyond|above|big|further|back|forward|into|through)\b/i,
  TS: /^\/SCI/i,
  R: /^&/,
  Phoenix: /^,\s*(?:AZ|Arizona)\b/,
};

interface Alias {
  name: string;
  listOnly: boolean;
  /** the alias as written in the table */
  text: string;
}

const anyCase = new Map<string, Alias>();
const exactCase = new Map<string, Alias>();

/** "React-Native", "react native" and "ReactNative" share one key. */
const key = (text: string) => text.replace(/[\s-]/g, "");

for (const [name = "", ...aliases] of TECHS) {
  const restricted = aliases.some(
    (a) => /^[=~]/.test(a) && a.slice(1) === name,
  );
  for (const alias of restricted ? aliases : [name, ...aliases]) {
    if (alias.startsWith("=") || alias.startsWith("~")) {
      exactCase.set(key(alias.slice(1)), {
        name,
        listOnly: alias.startsWith("~"),
        text: alias.slice(1),
      });
    } else {
      anyCase.set(key(alias).toLowerCase(), {
        name,
        listOnly: false,
        text: alias,
      });
    }
  }
}

function matcher(table: Map<string, Alias>, flags: string): RegExp {
  const alternatives = [...table.values()]
    // longest first, so "javascript" wins over "java" at the same position
    .sort((a, b) => b.text.length - a.text.length)
    .map(({ text }) =>
      text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[ -]/g, "[ -]?"),
    );
  // \b does not work around "+", "#" or ".", so the edges are spelled out:
  // no letter or digit before, and no letter, digit, "+" or "#" after
  return new RegExp(
    `(?<![A-Za-z0-9_])(?:${alternatives.join("|")})(?![A-Za-z0-9_+#])`,
    flags,
  );
}

const ANY_CASE = matcher(anyCase, "gi");
const EXACT_CASE = matcher(exactCase, "g");
const LINKS_AND_EMAILS = /https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+/g;

function isListItem(text: string, start: number, end: number): boolean {
  const before = text.slice(Math.max(0, start - 8), start);
  const after = text.slice(end, end + 6);
  const opens = /(?:[,/(|•·:+&]|\b(?:and|or|in|with|using) )[ \t]*$/i.test(
    before,
  );
  const closes =
    end === text.length ||
    /^[ \t]*(?:[\n,/)|;:+&]|\.(?:\s|$)|(?:and|or)\b)/i.test(after);
  return opens && closes;
}

/** Technologies named in the text, in order of first appearance. */
export function extractStack(text: string): string[] {
  const clean = text.replace(LINKS_AND_EMAILS, " ");
  const firstSeen = new Map<string, number>();
  const spans: [number, number][] = [];

  const record = (name: string, at: number) => {
    const known = firstSeen.get(name);
    if (known === undefined || at < known) firstSeen.set(name, at);
  };

  for (const match of clean.matchAll(ANY_CASE)) {
    const alias = anyCase.get(key(match[0]).toLowerCase());
    if (!alias) continue;
    spans.push([match.index, match.index + match[0].length]);
    record(alias.name, match.index);
  }

  for (const match of clean.matchAll(EXACT_CASE)) {
    const alias = exactCase.get(key(match[0]));
    if (!alias) continue;
    const start = match.index;
    const end = start + match[0].length;
    // "React" inside an already matched "React Native" is not a second find
    if (spans.some(([from, to]) => start >= from && end <= to)) continue;
    if (alias.listOnly && !isListItem(clean, start, end)) continue;
    if (NOT_WHEN_FOLLOWED_BY[match[0]]?.test(clean.slice(end, end + 12))) {
      continue;
    }
    record(alias.name, start);
  }

  return [...firstSeen].sort((a, b) => a[1] - b[1]).map(([name]) => name);
}
