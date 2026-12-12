export interface FoundPost {
  element: Element;
  text: string;
  url: string;
  company?: string;
  title?: string;
  rows?: HTMLElement[];
  // iso, utc
  postedAt?: string;
}

export interface SiteAdapter {
  source: string;
  host: string;
  dynamic?: boolean;
  matches(url: URL, doc: Document): boolean;
  posts(doc: Document, url: URL): FoundPost[];
  bar?(doc: Document): Element | null;
}
