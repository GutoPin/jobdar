/** One job post found on a page. */
export interface FoundPost {
  /** where the post's text starts; the label goes right before it */
  element: Element;
  text: string;
  /** link to this post in particular, with nothing after the path it needs */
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
  /** the one host this adapter reads */
  host: string;
  /**
   * The site draws the post with JavaScript, or swaps it for another, without
   * loading a new page. The content script keeps watching such a page.
   */
  dynamic?: boolean;
  matches(url: URL, doc: Document): boolean;
  /** `url` is the address of the page */
  posts(doc: Document, url: URL): FoundPost[];
}
