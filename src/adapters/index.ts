import { ashby } from "./ashby";
import { greenhouse } from "./greenhouse";
import { hackernews } from "./hackernews";
import { lever } from "./lever";
import type { SiteAdapter } from "./types";

/** Every site the extension reads. One host each. */
export const ADAPTERS: SiteAdapter[] = [hackernews, greenhouse, lever, ashby];
