/** One job post found on a page. */
export interface FoundPost {
  /** where the post's text starts; the label goes right before it */
  element: Element;
  text: string;
  /** link to this post in particular */
  url: string;
  company?: string;
  title?: string;
}

/**
 * Knows one site: how to tell a page with job posts, and where their text is.
 * It extracts nothing from the text; that is the job of `extract/`.
 */
export interface SiteAdapter {
  /** stored in JobPost.source */
  source: string;
  matches(url: URL, doc: Document): boolean;
  posts(doc: Document): FoundPost[];
}
