import { describe, expect, it, vi } from "vitest";

import bachmanDevConfig from "../src/oxlint/index.ts";

vi.setConfig({ testTimeout: 100 });

// Every plugin is turned off by an option with the plugin's own name
const PLUGINS = ["eslint", "import", "jsdoc", "oxc", "promise", "typescript", "unicorn", "vitest"] as const;

function getPlugin(rule: string): string {
  const separator = rule.indexOf("/");
  return separator === -1 ? "eslint" : rule.slice(0, separator);
}

function getRulePlugins(rules: object = {}): string[] {
  return [...new Set(Object.keys(rules).map((rule) => getPlugin(rule)))].toSorted();
}

describe("oxlint plugin options", () => {
  it("turns on every plugin by default", () => {
    const config = bachmanDevConfig();
    expect(config.plugins).toStrictEqual(PLUGINS);
    expect(getRulePlugins(config.rules)).toStrictEqual(PLUGINS);
  });

  it.for(PLUGINS)("leaves out only the %s plugin and its rules when it's set to false", (plugin) => {
    const remaining = PLUGINS.filter((name) => name !== plugin);
    const config = bachmanDevConfig({ [plugin]: false });
    expect(config.plugins).toStrictEqual(remaining);
    expect(getRulePlugins(config.rules)).toStrictEqual(remaining);
  });
});
