// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { blockText, withHeader } from "../../src/adapters/text";

const body = (html: string) =>
  new DOMParser().parseFromString(html, "text/html").body;

describe("blockText", () => {
  it("gives one line per paragraph, heading and list item", () => {
    expect(
      blockText(
        body(
          "<h2>Stack</h2><p>We use <b>Go</b> and Rust.</p><ul><li>AWS</li><li>Kafka</li></ul>",
        ),
      ),
    ).toBe("Stack\nWe use Go and Rust.\nAWS\nKafka");
  });

  it("breaks the line at a br", () => {
    expect(blockText(body("<p>Remote<br>Full time</p>"))).toBe(
      "Remote\nFull time",
    );
  });

  it("collapses the spacing of the markup", () => {
    expect(
      blockText(
        body(
          "<div>\n   <p>  Senior&nbsp;Engineer  </p>\n\n  <p>Remote</p>\n</div>",
        ),
      ),
    ).toBe("Senior Engineer\nRemote");
  });

  it("leaves out what is not the post: forms, buttons, menus, scripts", () => {
    expect(
      blockText(
        body(
          "<nav>Jobs</nav><p>Remote (US)</p><button>Apply</button>" +
            "<form><select><option>Germany</option></select></form>" +
            "<script>var x = 'Brazil'</script><style>p{}</style>",
        ),
      ),
    ).toBe("Remote (US)");
  });
});

describe("withHeader", () => {
  it("puts the page's fields on a first line, the way a Hacker News post has them", () => {
    expect(
      withHeader(["Acme", "Engineer", "Remote, Canada"], "We use Go."),
    ).toBe("Acme | Engineer | Remote, Canada\n\nWe use Go.");
  });

  it("skips empty fields and keeps a field from splitting in two", () => {
    expect(
      withHeader([undefined, " Engineer  II ", "", "US | EU"], "Body"),
    ).toBe("Engineer II | US / EU\n\nBody");
  });
});
