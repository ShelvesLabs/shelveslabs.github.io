import { satteri } from "@astrojs/markdown-satteri";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import { defineConfig } from "astro/config";
import { features, hastPlugins } from "./src/markdown/index.ts";

export default defineConfig({
  site: "https://shelveslabs.github.io",
  trailingSlash: "always",
  compressHTML: false,
  // The pages' screenshots, each in the sizes a screen may ask for.
  image: { layout: "constrained", breakpoints: [360, 720, 1281] },
  markdown: {
    syntaxHighlight: false,
    processor: satteri({ features, hastPlugins }),
  },
  integrations: [mdx(), react()],
  vite: {
    // The gallery is read from a clone of the library: its imports of the library and of React
    // resolve to the site's own install, one copy of each.
    resolve: { dedupe: ["@shelveslabs/ui", "react", "react-dom"] },
  },
});
