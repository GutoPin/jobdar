const BLOCKS = new Set(
  "ADDRESS ARTICLE ASIDE BLOCKQUOTE BR DD DIV DL DT FIELDSET FOOTER H1 H2 H3 H4 H5 H6 HEADER HR LI MAIN OL P PRE SECTION TABLE TD TH TR UL".split(
    " ",
  ),
);
// never part of what a post says: application forms list every country
const SKIPPED = new Set(
  "BUTTON FORM NAV NOSCRIPT SCRIPT SELECT STYLE SVG TEMPLATE".split(" "),
);

/**
 * Selector for anything but a label this extension put on the page. An adapter
 * that points at "the first element" must not point at its own label, or the
 * next look at the page would move the label there, and so on.
 */
export const NOT_LABEL = ":not([data-jobdar])";

/** Collapses the spacing of the markup; undefined when nothing is left. */
export function clean(text: string | null | undefined): string | undefined {
  return text?.replace(/\s+/g, " ").trim() || undefined;
}

/** The text a reader sees in an element, one line per paragraph or list item. */
export function blockText(root: Node): string {
  let text = "";
  const walk = (node: Node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) text += child.textContent ?? "";
      if (child.nodeType !== 1) continue;
      const tag = (child as Element).tagName.toUpperCase();
      if (SKIPPED.has(tag)) continue;
      const block = BLOCKS.has(tag);
      if (block) text += "\n";
      walk(child);
      if (block) text += "\n";
    }
  };
  walk(root);
  return text
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n[ \n]*/g, "\n")
    .trim();
}

/**
 * Puts the page's own fields on a first line, "Company | Title | Remote, US",
 * and the body below. That is the shape of a Hacker News post, the one the
 * extractors were built on: they trust the first line over the body.
 */
export function withHeader(
  fields: (string | null | undefined)[],
  body: string,
): string {
  const header = fields
    // a "|" inside a field would split it in two
    .map((field) => clean(field?.replaceAll("|", "/")))
    .filter(Boolean)
    .join(" | ");
  return `${header}\n\n${body}`.trim();
}
