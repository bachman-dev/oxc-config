import * as fsPromises from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

import type { OxlintConfig, OxlintOverride } from "oxlint";
import { describe, expect, it, vi } from "vitest";

import bachmanDev from "../src/oxfmt/index.ts";
import bachmanDevConfig from "../src/oxlint/index.ts";

// Most tests here only build a config, but a few run oxlint itself against a component
vi.setConfig({ testTimeout: 10_000 });

const OXLINT_DIRECTORY = path.dirname(createRequire(import.meta.url).resolve("oxlint/package.json"));
const OXFMT_DIRECTORY = path.dirname(createRequire(import.meta.url).resolve("oxfmt/package.json"));

const ASTRO_GLOB = "**/*.astro";

const ASTRO_GLOBS = [ASTRO_GLOB];

const SVELTE_GLOB = "**/*.svelte";

const SVELTE_GLOBS = [SVELTE_GLOB];

// A component trips every rule the Astro override adjusts: a PascalCase name, the `Astro` and `document` globals,
// and top-level declarations in a `<script>` tag with no imports or exports
const ASTRO_COMPONENT = `---
const { title } = Astro.props;
---

<h1>{title}</h1>

<script>
  const heading = document.querySelector("h1");
  heading?.classList.add("loaded");
</script>
`;

// The rules our rule groups set differently for Astro components
const ASTRO_RULES = ["import/unambiguous", "no-implicit-globals", "unicorn/filename-case"];

// A component trips everything the Svelte override adjusts: a PascalCase name, runes and the `document` global, and a
// `<script>` tag with no imports or exports
const SVELTE_COMPONENT = `<script>
  const { title } = $props();
  let count = $state(0);

  $effect(() => {
    document.title = title;
  });

  function increment() {
    count += 1;
  }
</script>

<button onclick={increment}>{title}: {count}</button>
`;

// The runes are available in modules too
const SVELTE_MODULE = `const counter = $state({ value: 0 });

export default counter;
`;

const SVELTE_FILES = {
  "Counter.svelte": SVELTE_COMPONENT,
  "+page.svelte": SVELTE_COMPONENT,
  "counter-state.svelte.js": SVELTE_MODULE,
};

// The rules our rule groups set differently for Svelte components
const SVELTE_RULES = ["import/unambiguous", "unicorn/filename-case"];

interface LintDiagnostic {
  code: string;
  filename: string;
}

function isLintReport(value: unknown): value is { diagnostics: LintDiagnostic[] } {
  return typeof value === "object" && value !== null && "diagnostics" in value && Array.isArray(value.diagnostics);
}

async function writeFiles(directory: string, files: Record<string, string>): Promise<void> {
  await Promise.all(
    Object.entries(files).map(
      async ([name, content]) => await fsPromises.writeFile(path.join(directory, name), content, "utf8"),
    ),
  );
}

// Runs oxlint over the files, and returns the codes of the problems it reports
async function lintFiles(config: object, files: Record<string, string>): Promise<string[]> {
  const directory = await fsPromises.mkdtemp(path.join(tmpdir(), "oxc-config-lint-"));
  try {
    const configPath = path.join(directory, ".oxlintrc.json");
    await writeFiles(directory, { ...files, ".oxlintrc.json": JSON.stringify(config) });
    const oxlintBin = path.join(OXLINT_DIRECTORY, "bin", "oxlint");
    let reported: string;
    try {
      reported = execFileSync(process.execPath, [oxlintBin, "--config", configPath, "--format", "json", directory], {
        encoding: "utf8",
      });
    } catch (error) {
      // Oxlint exits non-zero when it finds errors, but still reports them
      if (typeof error === "object" && error !== null && "stdout" in error && typeof error.stdout === "string") {
        reported = error.stdout;
      } else {
        throw error;
      }
    }
    const report: unknown = JSON.parse(reported);
    if (!isLintReport(report)) {
      throw new TypeError("Expected oxlint to report an object with a diagnostics array");
    }
    return report.diagnostics.map((diagnostic) => diagnostic.code);
  } finally {
    await fsPromises.rm(directory, { force: true, recursive: true });
  }
}

function findOverrides(config: OxlintConfig, glob: string): OxlintOverride[] {
  return (config.overrides ?? []).filter((override) => override.files.includes(glob));
}

function findEnvOverrides(config: OxlintConfig, glob: string): OxlintOverride[] {
  return findOverrides(config, glob).filter((override) => typeof override.env === "object");
}

function getOverrideRuleNames(config: OxlintConfig, glob: string): string[] {
  return findOverrides(config, glob).flatMap((override) => Object.keys(override.rules ?? {}));
}

// The attribute is written out in full so the Astro options' `allowShorthand: true` has something to change
const UNFORMATTED_ASTRO_COMPONENT = `---
const {title}=Astro.props
---
<h1 title={title}>{title}</h1>
`;

// The sections are out of order, and the attribute is written out in full
const UNFORMATTED_SVELTE_COMPONENT = `<style>
h1{color:red}
</style>
<h1 title={title}>{title}</h1>
<script>
const {title}=$props()
</script>
`;

const FORMATTED_SVELTE_COMPONENT = `<script>
  const { title } = $props();
</script>

<h1 {title}>{title}</h1>

<style>
  h1 {
    color: red;
  }
</style>
`;

// An MDX page with Astro and Svelte code blocks; neither `@astrojs/compiler-rs` nor `svelte` is installed here, so
// oxfmt can only format it if those code blocks in MDX are left off
const MDX_PAGE = `# Heading

\`\`\`astro
<h1 title={title}>{title}</h1>
\`\`\`

\`\`\`svelte
<h1 title={title}>{title}</h1>
\`\`\`
`;

// Runs oxfmt over a component and an MDX page, and returns the component as formatted
async function formatProject(config: object, componentName: string, component: string): Promise<string> {
  const directory = await fsPromises.mkdtemp(path.join(tmpdir(), "oxc-config-format-"));
  try {
    const configPath = path.join(directory, ".oxfmtrc.json");
    await writeFiles(directory, {
      ".oxfmtrc.json": JSON.stringify(config),
      [componentName]: component,
      "page.mdx": MDX_PAGE,
    });
    const oxfmtBin = path.join(OXFMT_DIRECTORY, "bin", "oxfmt");
    execFileSync(process.execPath, [oxfmtBin, "--config", configPath, "--write", directory], { stdio: "pipe" });
    return await fsPromises.readFile(path.join(directory, componentName), "utf8");
  } finally {
    await fsPromises.rm(directory, { force: true, recursive: true });
  }
}

// Type-aware linting needs a tsconfig and tsgolint; the UI framework overrides don't depend on either
const NOT_TYPE_AWARE = { options: { typeAware: false, typeCheck: false } };

describe("oxlint uiFrameworks", () => {
  it("adds no override for Astro components by default", () => {
    expect(findOverrides(bachmanDevConfig(), ASTRO_GLOB)).toStrictEqual([]);
  });

  it("sets the Astro environments when astro is listed", () => {
    expect(findEnvOverrides(bachmanDevConfig({ uiFrameworks: ["astro"] }), ASTRO_GLOB)).toStrictEqual([
      { files: ASTRO_GLOBS, env: { astro: true, browser: true } },
    ]);
  });

  it("turns on the Astro rule overrides when astro is listed", () => {
    expect(getOverrideRuleNames(bachmanDevConfig({ uiFrameworks: ["astro"] }), ASTRO_GLOB).toSorted()).toStrictEqual(
      ASTRO_RULES,
    );
  });

  it("sets the Astro environments once when astro is listed twice", () => {
    expect(findEnvOverrides(bachmanDevConfig({ uiFrameworks: ["astro", "astro"] }), ASTRO_GLOB)).toHaveLength(1);
  });

  it("leaves out rule overrides from plugins that are turned off", () => {
    expect(
      getOverrideRuleNames(bachmanDevConfig({ uiFrameworks: ["astro"], unicorn: false }), ASTRO_GLOB),
    ).not.toContain("unicorn/filename-case");
  });

  it("applies the user's own overrides after the Astro override", () => {
    const userOverride = { files: ASTRO_GLOBS, rules: { "no-alert": "off" as const } };
    const { overrides } = bachmanDevConfig({ uiFrameworks: ["astro"] }, { overrides: [userOverride] });
    expect(overrides?.at(-1)).toStrictEqual(userOverride);
  });

  it("reports the Astro-specific problems in a component without the Astro override", async () => {
    expect.hasAssertions();
    const codes = await lintFiles(bachmanDevConfig(undefined, NOT_TYPE_AWARE), { "Heading.astro": ASTRO_COMPONENT });
    expect(codes).toStrictEqual(
      expect.arrayContaining([
        "eslint(no-implicit-globals)",
        "eslint(no-undef)",
        "import(unambiguous)",
        "unicorn(filename-case)",
      ]),
    );
  });

  it("lints a component cleanly with the Astro override", async () => {
    expect.hasAssertions();
    const codes = await lintFiles(bachmanDevConfig({ uiFrameworks: ["astro"] }, NOT_TYPE_AWARE), {
      "Heading.astro": ASTRO_COMPONENT,
    });
    expect(codes).toStrictEqual([]);
  });

  it("adds no override for Svelte components by default or for another framework", () => {
    expect(findOverrides(bachmanDevConfig(), SVELTE_GLOB)).toStrictEqual([]);
    expect(findOverrides(bachmanDevConfig({ uiFrameworks: ["astro"] }), SVELTE_GLOB)).toStrictEqual([]);
  });

  it("sets the Svelte environments when svelte is listed", () => {
    expect(findEnvOverrides(bachmanDevConfig({ uiFrameworks: ["svelte"] }), SVELTE_GLOB)).toStrictEqual([
      { files: [SVELTE_GLOB, "**/*.svelte.{js,ts}"], env: { svelte: true, browser: true } },
    ]);
  });

  it("turns on the Svelte rule overrides when svelte is listed", () => {
    const config = bachmanDevConfig({ uiFrameworks: ["svelte"] });
    expect(getOverrideRuleNames(config, SVELTE_GLOB).toSorted()).toStrictEqual(SVELTE_RULES);
    expect(findOverrides(config, ASTRO_GLOB)).toStrictEqual([]);
  });

  it("applies each framework's overrides when both are listed", () => {
    const config = bachmanDevConfig({ uiFrameworks: ["astro", "svelte"] });
    expect(getOverrideRuleNames(config, ASTRO_GLOB).toSorted()).toStrictEqual(ASTRO_RULES);
    expect(getOverrideRuleNames(config, SVELTE_GLOB).toSorted()).toStrictEqual(SVELTE_RULES);
  });

  it("reports the Svelte-specific problems in Svelte files without the Svelte override", async () => {
    expect.hasAssertions();
    const codes = await lintFiles(bachmanDevConfig(undefined, NOT_TYPE_AWARE), SVELTE_FILES);
    expect(codes).toStrictEqual(
      expect.arrayContaining(["eslint(no-undef)", "import(unambiguous)", "unicorn(filename-case)"]),
    );
  });

  it("lints Svelte files cleanly with the Svelte override", async () => {
    expect.hasAssertions();
    const codes = await lintFiles(bachmanDevConfig({ uiFrameworks: ["svelte"] }, NOT_TYPE_AWARE), SVELTE_FILES);
    expect(codes).toStrictEqual([]);
  });
});

describe("oxfmt uiFrameworks", () => {
  const ASTRO_OPTIONS = { allowShorthand: true, compressHTML: "jsx", skipFrontmatter: false };

  it("leaves Astro code blocks in MDX off and adds no override by default", () => {
    const config = bachmanDev();
    expect(config.astro).toBe(false);
    expect(config.overrides).toStrictEqual([]);
  });

  it("applies the Astro options to Astro components only when astro is listed", () => {
    const config = bachmanDev({ uiFrameworks: ["astro"] });
    expect(config.astro).toBe(false);
    expect(config.overrides).toStrictEqual([{ files: ASTRO_GLOBS, options: { astro: ASTRO_OPTIONS } }]);
  });

  it("adds the Astro override once when astro is listed twice", () => {
    expect(bachmanDev({ uiFrameworks: ["astro", "astro"] }).overrides).toHaveLength(1);
  });

  it("merges the user's own astro object over the Astro options", () => {
    const config = bachmanDev({ uiFrameworks: ["astro"] }, { astro: { skipFrontmatter: true } });
    expect(config.astro).toStrictEqual({ skipFrontmatter: true });
    expect(config.overrides).toStrictEqual([
      { files: ASTRO_GLOBS, options: { astro: { ...ASTRO_OPTIONS, skipFrontmatter: true } } },
    ]);
  });

  it("keeps the Astro options when the user turns on Astro code blocks in MDX with true", () => {
    const config = bachmanDev({ uiFrameworks: ["astro"] }, { astro: true });
    expect(config.astro).toBe(true);
    expect(config.overrides).toStrictEqual([{ files: ASTRO_GLOBS, options: { astro: ASTRO_OPTIONS } }]);
  });

  it("formats a component with oxfmt's defaults without the Astro override", async () => {
    expect.assertions(1);
    await expect(formatProject(bachmanDev(), "Heading.astro", UNFORMATTED_ASTRO_COMPONENT)).resolves.toContain(
      "<h1 title={title}>",
    );
  });

  it("formats a component with the Astro options, and MDX without the Astro compiler, with the Astro override", async () => {
    expect.assertions(1);
    await expect(
      formatProject(bachmanDev({ uiFrameworks: ["astro"] }), "Heading.astro", UNFORMATTED_ASTRO_COMPONENT),
    ).resolves.toContain("<h1 {title}>");
  });

  it("applies the user's own overrides after the Astro override", () => {
    const userOverride = { files: ["**/*.md"], options: { proseWrap: "always" as const } };
    expect(bachmanDev({ uiFrameworks: ["astro"] }, { overrides: [userOverride] }).overrides).toStrictEqual([
      { files: ASTRO_GLOBS, options: { astro: ASTRO_OPTIONS } },
      userOverride,
    ]);
  });

  const SVELTE_OPTIONS = {
    allowShorthand: true,
    indentScriptAndStyle: true,
    sortOrder: "options-scripts-markup-styles",
  };

  it("applies the Svelte options to Svelte components only when svelte is listed", () => {
    expect(bachmanDev().svelte).toBe(false);
    const config = bachmanDev({ uiFrameworks: ["svelte"] });
    expect(config.svelte).toBe(false);
    expect(config.overrides).toStrictEqual([{ files: SVELTE_GLOBS, options: { svelte: SVELTE_OPTIONS } }]);
  });

  it("adds an override for each framework when both are listed", () => {
    expect(bachmanDev({ uiFrameworks: ["astro", "svelte"] }).overrides).toStrictEqual([
      { files: ASTRO_GLOBS, options: { astro: ASTRO_OPTIONS } },
      { files: SVELTE_GLOBS, options: { svelte: SVELTE_OPTIONS } },
    ]);
  });

  it("merges the user's own svelte object over the Svelte options", () => {
    const config = bachmanDev({ uiFrameworks: ["svelte"] }, { svelte: { indentScriptAndStyle: false } });
    expect(config.svelte).toStrictEqual({ indentScriptAndStyle: false });
    expect(config.overrides).toStrictEqual([
      { files: SVELTE_GLOBS, options: { svelte: { ...SVELTE_OPTIONS, indentScriptAndStyle: false } } },
    ]);
  });

  // Our Svelte options match oxfmt's defaults, so the result is the same either way
  it.for([{ uiFrameworks: [] }, { uiFrameworks: ["svelte" as const] }])(
    "formats a Svelte component, and MDX without the Svelte compiler, with $uiFrameworks",
    async (options) => {
      expect.assertions(1);
      await expect(formatProject(bachmanDev(options), "Heading.svelte", UNFORMATTED_SVELTE_COMPONENT)).resolves.toBe(
        FORMATTED_SVELTE_COMPONENT,
      );
    },
  );
});
