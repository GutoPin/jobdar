import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  srcDir: "src",
  // wxt builds firefox as mv2 unless told otherwise
  manifestVersion: 3,
  modules: ["@wxt-dev/module-react"],
  manifest: { name: "Jobdar" },
  vite: () => ({ plugins: [tailwindcss()] }),
});
