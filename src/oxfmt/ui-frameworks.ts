import type { AstroConfig } from "oxfmt";

import type { UiFramework } from "../types.ts";
import type { OxfmtUiFrameworkMetadata } from "./types.ts";

const astro: OxfmtUiFrameworkMetadata = {
  name: "Astro",
  description:
    "Oxfmt formats Astro components out of the box, whether or not `astro` is listed; listing it applies our preferred Astro options to them.",
  files: {
    description: "Astro components",
    globs: ["**/*.astro"],
  },
  settings: {
    astro: {
      setting: {
        allowShorthand: true,
        compressHTML: "jsx",
        skipFrontmatter: false,
      } satisfies Required<AstroConfig>,
      explanation: [
        "`allowShorthand: true` mirrors the `object-shorthand` oxlint rule, so `{title}` is preferred over `title={title}`",
        '`compressHTML: "jsx"` is oxfmt\'s default; change it if your project changes Astro\'s own `compressHTML` setting. Under `"jsx"` the template is laid out as JSX, so `jsxSingleQuote` applies to it; under `"html"` or `"none"` it\'s laid out as HTML, and `htmlWhitespaceSensitivity` applies instead',
        "`skipFrontmatter: false` so the frontmatter is formatted like any other TypeScript",
      ],
    },
  },
  admonishments: [
    {
      type: "note",
      text: "These options are only applied to Astro components; ` ```astro ` code blocks in MDX are left alone (see the [astro](#astro) setting above for why, and how to turn them on).",
    },
  ],
};

const uiFrameworks: Record<UiFramework, OxfmtUiFrameworkMetadata> = {
  astro,
};

export default uiFrameworks;
