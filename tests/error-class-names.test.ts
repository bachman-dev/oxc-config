import * as fsPromises from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

import type { OxlintConfig } from "oxlint";
import { describe, expect, it, vi } from "vitest";

import bachmanDevConfig, { type ErrorClassName } from "../src/oxlint/index.ts";

// Most tests here only build a config, but a few run oxlint itself
vi.setConfig({ testTimeout: 10_000 });

const OXLINT_DIRECTORY = path.dirname(createRequire(import.meta.url).resolve("oxlint/package.json"));

const RULE = "preserve-caught-error";

const ERROR_CLASS_NAMES: ErrorClassName[] = ["AppError", { name: "HttpError", argumentPosition: 3 }];

// Each class is thrown without the caught error, then with it where the class takes its options
const RETHROWN_ERRORS = `try { run(); } catch (error) { throw new AppError("Failed"); }
try { run(); } catch (error) { throw new AppError("Failed", { cause: error }); }
try { run(); } catch (error) { throw new HttpError(500, "Failed"); }
try { run(); } catch (error) { throw new HttpError(500, "Failed", { cause: error }); }
`;

// Type-aware linting needs a tsconfig and tsgolint; this rule doesn't depend on either
const NOT_TYPE_AWARE = { options: { typeAware: false, typeCheck: false } };

function getRuleSettings(config: OxlintConfig): unknown {
  return config.rules?.[RULE];
}

// Returns the line of each problem that `preserve-caught-error` reports
async function lintRethrownErrors(config: OxlintConfig): Promise<number[]> {
  const directory = await fsPromises.mkdtemp(path.join(tmpdir(), "oxc-config-errors-"));
  try {
    const configPath = path.join(directory, ".oxlintrc.json");
    await fsPromises.writeFile(configPath, JSON.stringify(config), "utf8");
    await fsPromises.writeFile(path.join(directory, "errors.js"), RETHROWN_ERRORS, "utf8");
    const oxlintBin = path.join(OXLINT_DIRECTORY, "bin", "oxlint");
    let reported: string;
    try {
      reported = execFileSync(process.execPath, [oxlintBin, "--config", configPath, "--format", "unix", directory], {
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
    // An invalid config also exits non-zero, so make sure the file was actually linted
    if (!reported.includes("errors.js:")) {
      throw new Error(`Expected oxlint to report problems in errors.js, but got: ${reported}`);
    }
    return [...reported.matchAll(/errors\.js:(?<line>\d+):.*eslint\(preserve-caught-error\)/gv)].map((match) =>
      Number(match.groups?.line),
    );
  } finally {
    await fsPromises.rm(directory, { force: true, recursive: true });
  }
}

describe("oxlint errorClassNames", () => {
  it("passes no error class names to the rule by default", () => {
    const expected = ["error", { errorClassNames: [], requireCatchParameter: true }];
    expect(getRuleSettings(bachmanDevConfig())).toStrictEqual(expected);
    expect(getRuleSettings(bachmanDevConfig({}))).toStrictEqual(expected);
  });

  it("passes names and argument positions to the rule", () => {
    expect(getRuleSettings(bachmanDevConfig({ errorClassNames: ERROR_CLASS_NAMES }))).toStrictEqual([
      "error",
      { errorClassNames: ERROR_CLASS_NAMES, requireCatchParameter: true },
    ]);
  });

  it("doesn't carry error class names over to configs built later", () => {
    bachmanDevConfig({ errorClassNames: ERROR_CLASS_NAMES });
    expect(getRuleSettings(bachmanDevConfig())).toStrictEqual([
      "error",
      { errorClassNames: [], requireCatchParameter: true },
    ]);
  });

  it("leaves the rule out when the eslint rules are turned off", () => {
    const config = bachmanDevConfig({ errorClassNames: ERROR_CLASS_NAMES, eslint: false });
    expect(config.rules).not.toHaveProperty(RULE);
  });

  it("lets the user's own rule settings win", () => {
    const config = bachmanDevConfig({ errorClassNames: ERROR_CLASS_NAMES }, { rules: { [RULE]: "off" } });
    expect(getRuleSettings(config)).toBe("off");
  });

  it("only checks built-in error classes by default", async () => {
    expect.hasAssertions();
    await expect(lintRethrownErrors(bachmanDevConfig({}, NOT_TYPE_AWARE))).resolves.toStrictEqual([]);
  });

  it("reports listed error classes that are missing the caught error", async () => {
    expect.hasAssertions();
    const config = bachmanDevConfig({ errorClassNames: ERROR_CLASS_NAMES }, NOT_TYPE_AWARE);
    await expect(lintRethrownErrors(config)).resolves.toStrictEqual([1, 3]);
  });
});
