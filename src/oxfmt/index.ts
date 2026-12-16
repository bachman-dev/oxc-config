import type { FormatConfig, OxfmtConfig, OxfmtOverrideConfig } from "oxfmt";

import type { UiFramework } from "../types.ts";
import settings from "./settings.ts";
import type { OxfmtConfigMetaData, OxfmtConfigOptions, OxfmtUiFrameworkMetadata } from "./types.ts";
import uiFrameworks from "./ui-frameworks.ts";

function applySettings(config: OxfmtConfig, metadata: Partial<OxfmtConfigMetaData>): void {
  for (const [key, value] of Object.entries(metadata)) {
    if (typeof value.setting !== "undefined") {
      config[key] = value.setting;
    }
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// A framework's settings only apply to its own files, so they go in an override. When the user's configuration sets
// the same option to an object at the top level, its fields are merged over ours so the user still has the last word;
// otherwise the override would win over the user's top-level setting for these files.
function buildFrameworkOverride(framework: OxfmtUiFrameworkMetadata, userConfig?: OxfmtConfig): OxfmtOverrideConfig {
  const options: FormatConfig = {};
  for (const [key, value] of Object.entries(framework.settings)) {
    const userValue: unknown = userConfig?.[key];
    options[key] =
      isPlainObject(value.setting) && isPlainObject(userValue) ? { ...value.setting, ...userValue } : value.setting;
  }
  return { files: [...framework.files.globs], options };
}

export default function bachmanDev(options?: OxfmtConfigOptions, overrides?: OxfmtConfig): OxfmtConfig {
  const config: OxfmtConfig = {};
  applySettings(config, settings);
  const frameworkOverrides = [...new Set<UiFramework>(options?.uiFrameworks)].map((framework) =>
    buildFrameworkOverride(uiFrameworks[framework], overrides),
  );
  return {
    ...config,
    ...overrides,
    // The user's overrides come last so they win over ours for the files they share
    overrides: [...(config.overrides ?? []), ...frameworkOverrides, ...(overrides?.overrides ?? [])],
  };
}

// Re-exported so a consumer's `oxfmt.config.ts` can name the type in this module's public signature; see the same
// re-export in `src/oxlint/index.ts` for why TypeScript needs it.
export type { OxfmtConfig } from "oxfmt";
export type { UiFramework } from "../types.ts";
export type { OxfmtConfigOptions } from "./types.ts";
