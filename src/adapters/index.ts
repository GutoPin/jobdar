import { ashby } from "./ashby";
import { greenhouse } from "./greenhouse";
import { hackernews } from "./hackernews";
import { lever } from "./lever";
import type { SiteAdapter } from "./types";

export const ADAPTERS: SiteAdapter[] = [hackernews, greenhouse, lever, ashby];
