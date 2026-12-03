import { en } from "./strings/en";
import { es } from "./strings/es";

export const pick = (language: string) => (/^es\b/i.test(language) ? es : en);

export const t = pick(navigator.language);
