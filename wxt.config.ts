import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  srcDir: "src",
  // wxt builds firefox as mv2 unless told otherwise
  manifestVersion: 3,
  modules: ["@wxt-dev/module-react"],
  manifest: ({ browser }) => ({
    name: "Jobdar",
    description:
      "Muestra el stack, el salario, la modalidad y desde dónde contratan en la oferta que estás viendo.",
    ...(browser === "firefox" && {
      browser_specific_settings: {
        gecko: {
          id: "jobdar@gutopin",
          // the first version that asks for consent to send data
          strict_min_version: "140.0",
          data_collection_permissions: {
            required: ["none"],
            // the optional AI: one post's text and the user's own API key
            optional: ["websiteContent", "authenticationInfo"],
          },
        },
      },
    }),
  }),
  // The sources archive Mozilla asks for holds what is needed to build the
  // extension and nothing else.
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
