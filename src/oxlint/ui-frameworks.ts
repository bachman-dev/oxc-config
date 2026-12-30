import type { UiFramework } from "../types.ts";
import type { OxlintUiFrameworkMetadata } from "./types.ts";

const astro: OxlintUiFrameworkMetadata = {
  name: "Astro",
  description: "Oxlint lints the frontmatter and `<script>` tags of Astro components out of the box.",
  files: {
    description: "Astro components",
    globs: () => ["**/*.astro"],
  },
  env: {
    astro: {
      setting: true,
      explanation: "Defines the `Astro` global that's available in component frontmatter",
    },
    browser: {
      setting: true,
      explanation: "Defines browser globals such as `document` for the client-side code in `<script>` tags",
    },
  },
};

const svelte: OxlintUiFrameworkMetadata = {
  name: "Svelte",
  description: "Oxlint lints the `<script>` tags of Svelte components out of the box.",
  files: {
    description: "Svelte components and modules",
    globs: () => ["**/*.svelte", "**/*.svelte.{js,ts}"],
  },
  env: {
    svelte: {
      setting: true,
      explanation: "Defines the runes, such as `$state` and `$props`, that are available without an import",
    },
    browser: {
      setting: true,
      explanation:
        "Defines browser globals such as `document` for client-side code, such as in effects and event handlers",
    },
  },
  admonishments: [
    {
      type: "note",
      text: "Oxlint lints each `<script>` tag on its own, so in Svelte components `no-undef` warns about variables that are declared in `<script module>` and used in the other `<script>` tag, and about store subscriptions such as `$page`.",
    },
  ],
};

const uiFrameworks: Record<UiFramework, OxlintUiFrameworkMetadata> = {
  astro,
  svelte,
};

export default uiFrameworks;
