import type { OxlintConfig } from "oxlint";

import { eslint, importRules, jsdoc, oxc, promise, typescript, unicorn, vitest } from "./rules/index.ts";
import type { OxlintConfigOptions, OxlintRuleGroup } from "./types.ts";
import { buildOverrides, buildPlugins, buildRules } from "./utils.ts";

function buildBaseRuleGroups(options: OxlintConfigOptions): OxlintRuleGroup[] {
  const baseRuleGroups: OxlintRuleGroup[] = [];
  if (typeof options.eslint === "undefined" || options.eslint) {
    baseRuleGroups.push(eslint(options));
  }
  if (typeof options.import === "undefined" || options.import) {
    baseRuleGroups.push(importRules(options));
  }
  if (typeof options.jsdoc === "undefined" || options.jsdoc) {
    baseRuleGroups.push(jsdoc(options));
  }
  if (typeof options.oxc === "undefined" || options.oxc) {
    baseRuleGroups.push(oxc(options));
  }
  if (typeof options.promise === "undefined" || options.promise) {
    baseRuleGroups.push(promise(options));
  }
  if (typeof options.typescript === "undefined" || options.typescript) {
    baseRuleGroups.push(typescript(options));
  }
  if (typeof options.unicorn === "undefined" || options.unicorn) {
    baseRuleGroups.push(unicorn(options));
  }
  if (typeof options.vitest === "undefined" || options.vitest === true || Array.isArray(options.vitest)) {
    baseRuleGroups.push(vitest(options));
  }
  return baseRuleGroups;
}

export default function bachmanDevConfig(userOptions?: OxlintConfigOptions, overrides?: OxlintConfig): OxlintConfig {
  const options: OxlintConfigOptions = userOptions ?? {
    eslint: true,
    import: true,
    jsdoc: true,
    oxc: true,
    promise: true,
    typescript: true,
    unicorn: true,
    vitest: true,
  };
  const config: OxlintConfig = {
    categories: {
      correctness: "error",
      ...overrides?.categories,
    },
    options: {
      reportUnusedDisableDirectives: "error",
      typeAware: true,
      typeCheck: true,
      ...overrides?.options,
    },
    env: {
      es2025: true,
      ...overrides?.env,
    },
    globals: {
      ...overrides?.globals,
    },
  };

  const ourSettings: OxlintConfig["settings"] = {};
  if (typeof options.jsdoc === "undefined" || options.jsdoc) {
    ourSettings.jsdoc = {
      augmentsExtendsReplacesDocs: false,
      exemptDestructuredRootsFromChecks: false,
      ignoreInternal: false,
      ignorePrivate: false,
      ignoreReplacesDocs: true,
      implementsReplacesDocs: false,
      overrideReplacesDocs: true,
      tagNamePreference: {
        augments: {
          message: "@extends should be used over @augments as it is more evocative of classes and interfaces",
          replacement: "extends",
        },
        category: "category",
        remarks: "remarks",
      },
    };
  }
  if (typeof options.vitest === "undefined" || options.vitest === true || Array.isArray(options.vitest)) {
    ourSettings.vitest = {
      typecheck: true,
    };
  }
  config.settings = {
    ...ourSettings,
    ...overrides?.settings,
  };

  const baseRuleGroups = buildBaseRuleGroups(options);
  config.plugins = buildPlugins(baseRuleGroups, overrides);
  config.rules = buildRules(baseRuleGroups, overrides);
  config.overrides = buildOverrides(options, baseRuleGroups, overrides);

  if (Array.isArray(overrides?.extends)) {
    config.extends = overrides.extends;
  }
  if (Array.isArray(overrides?.ignorePatterns)) {
    config.ignorePatterns = overrides.ignorePatterns;
  }
  if (Array.isArray(overrides?.jsPlugins)) {
    config.jsPlugins = overrides.jsPlugins;
  }

  return config;
}

// Re-exported so a consumer's `oxlint.config.ts` can name the types in this module's public signature. Without a
// path to them through this package, TypeScript can't write a portable declaration for `export default
// bachmanDevConfig()` -- under pnpm, `oxlint` resolves through our own virtual store directory, which isn't
// reachable from the consumer by a bare specifier -- and it errors with TS2883 instead.
export type { OxlintConfig } from "oxlint";
export type { ErrorClassName, OxlintConfigOptions } from "./types.ts";
export type { UiFramework } from "../types.ts";
