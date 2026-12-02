const BLOCKS = new Set(
  "ADDRESS ARTICLE ASIDE BLOCKQUOTE BR DD DIV DL DT FIELDSET FOOTER H1 H2 H3 H4 H5 H6 HEADER HR LI MAIN OL P PRE SECTION TABLE TD TH TR UL".split(
    " ",
  ),
);
const SKIPPED = new Set(
  "BUTTON FORM NAV NOSCRIPT SCRIPT SELECT STYLE SVG TEMPLATE".split(" "),
);

// skips jobdar labels
export const NOT_LABEL = ":not([data-jobdar])";

export function clean(text: string | null | undefined): string | undefined {
  return text?.replace(/\s+/g, " ").trim() || undefined;
}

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

export function withHeader(
  fields: (string | null | undefined)[],
  body: string,
): string {
  const header = fields
    // a "|" inside would split the field
    .map((field) => clean(field?.replaceAll("|", "/")))
    .filter(Boolean)
    .join(" | ");
  return `${header}\n\n${body}`.trim();
}
