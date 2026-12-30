import type { AstroConfig, SvelteConfig } from "oxfmt";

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
        '`compressHTML: "jsx"` is oxfmt\'s default; change it if your project changes Astro\'s own `compressHTML` setting. Under `"jsx"` the template is laid out as JSX, so `jsxSingleQuote` applies to it; under `"html"` or `"none"` it\'s laid out as HTML. `htmlWhitespaceSensitivity` applies either way',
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

const svelte: OxfmtUiFrameworkMetadata = {
  name: "Svelte",
  description:
    "Oxfmt formats Svelte components out of the box, whether or not `svelte` is listed; listing it applies our preferred Svelte options to them. They currently match oxfmt's defaults, so listing it keeps them in place if those defaults ever change.",
  files: {
    description: "Svelte components",
    globs: ["**/*.svelte"],
  },
  settings: {
    svelte: {
      setting: {
        allowShorthand: true,
        indentScriptAndStyle: true,
        sortOrder: "options-scripts-markup-styles",
      } satisfies Required<SvelteConfig>,
      explanation: [
        "`allowShorthand: true` mirrors the `object-shorthand` oxlint rule, so `{title}` is preferred over `title={title}`",
        "`indentScriptAndStyle: true` indents the code inside `<script>` and `<style>` tags like the contents of any other tag",
        '`sortOrder: "options-scripts-markup-styles"` keeps the sections of every component in the same order, with the code first, then the markup that uses it, then its styles',
      ],
    },
  },
  admonishments: [
    {
      type: "note",
      text: "These options are only applied to Svelte components; ` ```svelte ` code blocks in MDX are left alone (see the [svelte](#svelte) setting above for why, and how to turn them on). `.svelte.js` and `.svelte.ts` modules are formatted like any other JavaScript or TypeScript file.",
    },
  ],
};

const uiFrameworks: Record<UiFramework, OxfmtUiFrameworkMetadata> = {
  astro,
  svelte,
};

export default uiFrameworks;
