import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  srcDir: "src",
  // firefox defaults to mv2
  manifestVersion: 3,
  modules: ["@wxt-dev/module-react"],
  manifest: ({ browser }) => ({
    name: "Jobdar",
    description:
      "Muestra el stack, el salario, la modalidad y desde dónde contratan en la oferta que estás viendo.",
    permissions: ["activeTab", "scripting"],
    ...(browser === "firefox" && {
      browser_specific_settings: {
        gecko: {
          id: "jobdar@gutopin",
          // first with data consent
          strict_min_version: "140.0",
          data_collection_permissions: {
            required: ["none"],
            optional: ["websiteContent", "authenticationInfo"],
          },
        },
      },
    }),
  }),
  zip: {
    includeSources: [
      "src/**",
      "public/**",
      "package.json",
      "pnpm-lock.yaml",
      "wxt.config.ts",
      "tsconfig.json",
      "README.md",
    ],
  },
  vite: () => ({ plugins: [tailwindcss()] }),
});
