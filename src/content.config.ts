import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// A page's id is its path without the extension, as the navigation lists it: `developers/index`.
const pages = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "./src/content/pages",
    generateId: ({ entry }) => entry.replace(/\.mdx?$/, ""),
  }),
  schema: z.object({
    title: z.string().optional(),
    nav: z.string().optional(),
    description: z.string().optional(),
  }),
});

export const collections = { pages };
