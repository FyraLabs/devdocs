import {
  defineConfig,
  defineDocs,
  frontmatterSchema,
  metaSchema,
} from "fumadocs-mdx/config";
import { remarkMdxMermaid } from 'fumadocs-core/mdx-plugins';
import RPMSpec from "./spec.json";
import rhai from "./rhai.json";

// You can customise Zod schemas for frontmatter and `meta.json` here
// see https://fumadocs.dev/docs/mdx/collections
export const docs = defineDocs({
  dir: "content/docs",
  docs: {
    schema: frontmatterSchema,
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    schema: metaSchema,
  },
});

export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: {
      langs: [
        // @ts-expect-error these actually work, even if it doesn't think the grammar is compatible
        { ...RPMSpec, aliases: ["rpmspec"] },
        // @ts-expect-error these actually work, even if it doesn't think the grammar is compatible
        { ...rhai, aliases: ["rhai"] },
      ],
      inline: "tailing-curly-colon",
      themes: {
        light: "github-light-default",
        dark: "github-dark-default",
      },
      // a few github-light-default colors (comments, ANSI white, purple) dip under 4.5:1 on the code block background
      colorReplacements: {
        "github-light-default": {
          "#6e7781": "#59636e",
          "#8c959f": "#59636e",
          "#8250df": "#6639ba",
        },
      },
    },
    remarkPlugins: [remarkMdxMermaid],

    // MDX options
  },
});
