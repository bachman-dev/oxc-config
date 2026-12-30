import type { DummyRuleMap, OxlintConfig } from "oxlint";

import type { Admonishment, RemoveIndex, UiFramework } from "../types.ts";

/**
 * An error class for `preserve-caught-error` to check. A name alone means the class takes its options (eg `{ cause }`)
 * as the second argument, like the built-in `Error`; use an object with a one-based `argumentPosition` if it's another
 * one.
 */
export type ErrorClassName = string | { name: string; argumentPosition: number };

export interface OxlintConfigOptions {
  eslint?: boolean;
  import?: boolean;
  jsdoc?: boolean;
  oxc?: boolean;
  promise?: boolean;
  typescript?: boolean;
  unicorm?: boolean;
  vitest?: boolean | string[];
  uiFrameworks?: UiFramework[];
  /** Error classes for `preserve-caught-error` to check in addition to the built-in ones */
  errorClassNames?: ErrorClassName[];
}

export interface OverrideGlobSet {
  description: string;
  globs: (config: OxlintConfigOptions) => string[];
}

export type OxlintRuleMetadata = {
  [Rule in keyof RemoveIndex<DummyRuleMap>]: {
    settings: DummyRuleMap[Rule];
    admonishments?: [first: Admonishment, ...rest: Admonishment[]];
    override?: {
      files: OverrideGlobSet;
      excludeFiles?: OverrideGlobSet;
      settings: DummyRuleMap[Rule];
    };
  };
};

export type LintPlugin = NonNullable<OxlintConfig["plugins"]>[number];

export interface OxlintRuleGroup {
  name: string;
  plugin: LintPlugin;
  description: string;
  changes?: string[];
  correctness: OxlintRuleMetadata;
  suspicious: OxlintRuleMetadata;
  restriction: OxlintRuleMetadata;
  perf: OxlintRuleMetadata;
  pedantic: OxlintRuleMetadata;
  style: OxlintRuleMetadata;
  nursery?: OxlintRuleMetadata;
  admonishments?: [first: Admonishment, ...rest: Admonishment[]];
}

// Rule groups are built from the user's options, so a rule's settings can depend on them
export type OxlintRuleGroupBuilder = (options: OxlintConfigOptions) => OxlintRuleGroup;

export type JsDocSettings = NonNullable<NonNullable<OxlintConfig["settings"]>["jsdoc"]>;
export type VitestSettings = NonNullable<NonNullable<OxlintConfig["settings"]>["vitest"]>;

export interface OxlintUiFrameworkMetadata {
  name: string;
  description: string;
  files: OverrideGlobSet;
  env: Record<string, { setting: boolean; explanation: string }>;
  admonishments?: [first: Admonishment, ...rest: Admonishment[]];
}
