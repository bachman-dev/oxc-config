# @bachman-dev/oxc-config

This project provides the following oxc shared configurations:

| Tool   | Description                                                                           | Settings                        |
| ------ | ------------------------------------------------------------------------------------- | ------------------------------- |
| oxfmt  | Used for formatting code and other documents in a codebase                            | [View](./src/oxfmt//README.md)  |
| oxlint | Enforces code style and quality by checking for errors and offering suggestions/fixes | [View](./src/oxlint//README.md) |

## Install

Make sure the following are added to your project's devDependencies:

```shell
pnpm add --save-dev --save-exact typescript oxfmt oxlint oxlint-tsgolint @bachman-dev/oxc-config
```

We assume that your `tsconfig.json` has the following type-checking settings configured:

```jsonc
{
  "compilerOptions": {
    "allowUnreachableCode": false,
    "allowUnusedLabels": false,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noImplicitReturns": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false,
    "strict": true,
    "useUnknownInCatchVariables": true,
    "target": "es2025", // or newer
  },
}
```

In your `oxfmt.config.ts` file, extend from the `bachmanDev` config method:

```ts
import bachmanDev from "@bachman-dev/oxc-config/oxfmt";
import { defineConfig } from "oxfmt";

export default defineConfig(bachmanDev());
```

For a project built with a UI framework, pass the framework's name in the `uiFrameworks` option to apply our formatting settings to that framework's files. `astro` and `svelte` are supported for now. Oxfmt formats `.astro` and `.svelte` files either way; listing a framework adds an override with our preferred options for its files. ` ```astro ` and ` ```svelte ` code blocks in MDX are left alone unless you turn them on yourself, which also needs the `@astrojs/compiler-rs` or `svelte` package installed, respectively (see the [`astro`](./src/oxfmt/README.md#astro) and [`svelte`](./src/oxfmt/README.md#svelte) settings).

```ts
import bachmanDev from "@bachman-dev/oxc-config/oxfmt";
import { defineConfig } from "oxfmt";

export default defineConfig(bachmanDev({ uiFrameworks: ["astro"] }));
```

The method accepts an oxfmt configuration object as the second parameter in case you need to override any global settings or add overrides for specific files:

```ts
import bachmanDev from "@bachman-dev/oxc-config/oxfmt";
import { defineConfig } from "oxfmt";

export default defineConfig(
  bachmanDev({}, { useTabs: true, overrides: [{ files: ["**/*.md"], options: { proseWrap: "never" } }] }),
);
```

In your `oxlint.config.ts` file, set a default export of the `bachmanDevConfig` config method:

```ts
import bachmanDevConfig from "@bachman-dev/oxc-config/oxlint";

export default bachmanDevConfig();
```

You can enable or disable certain sets of rules by passing a configuration object, setting the respective plugin name to `true` or `false`; for Vitest rules, you can also specify an array of glob patterns to evaluate test files if the default globs `["**/*.test.{ts,tsx,mts,cts}", "**/*.test-d.{ts,tsx,mts,cts}"]` are not suitable for your project.

```ts
import bachmanDevConfig from "@bachman-dev/oxc-config/oxlint";

export default bachmanDevConfig({ vitest: false });
```

If the project is built with a UI framework, list it in the `uiFrameworks` option to add an override that fits that framework's files. `astro` and `svelte` are supported for now. Leaving the option out (the default) adds nothing.

```ts
import bachmanDevConfig from "@bachman-dev/oxc-config/oxlint";

export default bachmanDevConfig({ uiFrameworks: ["astro"] });
```

If the project has its own error classes, list them in the `errorClassNames` option so the `preserve-caught-error` rule checks that they're given the caught error as their `cause`, just like the built-in error classes. A name alone means the class takes its options as the second argument, like `Error` does; if they're somewhere else, pass an object with the one-based `argumentPosition` instead.

```ts
import bachmanDevConfig from "@bachman-dev/oxc-config/oxlint";

export default bachmanDevConfig({
  // new AppError(message, { cause }) and new HttpError(status, message, { cause })
  errorClassNames: ["AppError", { name: "HttpError", argumentPosition: 3 }],
});
```

If the project needs a config change, you can override any oxlint settings by passing an override config as the second parameter.

```ts
import bachmanDevConfig from "@bachman-dev/oxc-config/oxlint";

export default bachmanDevConfig({ vitest: true }, { options: { typeAware: false, typeCheck: false } });
```

Both entry points re-export the config types they use, so you can name them without reaching for `oxlint` or `oxfmt`
directly: `OxlintConfig` and `OxlintConfigOptions` from `@bachman-dev/oxc-config/oxlint`, and `OxfmtConfig` and
`OxfmtConfigOptions` from `@bachman-dev/oxc-config/oxfmt`. Both also export `UiFramework`, and the oxlint entry
point exports `ErrorClassName`.

```ts
import bachmanDevConfig from "@bachman-dev/oxc-config/oxlint";
import type { OxlintConfigOptions } from "@bachman-dev/oxc-config/oxlint";

const options: OxlintConfigOptions = { vitest: ["**/*.spec.ts"] };

export default bachmanDevConfig(options);
```

## What's Changed from the ESLint Config

Because of how oxlint differs from (typescript-)eslint, and a desire to make some changes to our coding style in general, there are some differences from the ESLint config:

- The `language` setting has been removed due to oxlint not requiring us to juggle parser logic; instead, we disable some rules for TypeScript files using overrides -- either because they're checked by TypeScript, or are covered by a different/better `typescript` rule.
- The `allowBitwise` option has been removed, and the `no-bitwise` rule is always enabled by this config; going forward we plan to either keep our bitwise operations to very specific areas such that they can be disabled by line/file, or use external libraries (eg for Discord permission calculations).
- The `allowConsole` option has been removed, and the `no-console` rule is always enabled by this config; going forward, we expect either to create a logger that keeps our console usage to a single location, or we'll use a logging library such as [pino](https://getpino.io/#/) for more advanced logging needs. For console/cli apps, we'll use libraries ranging from basic text output to advanced TUI design as needed.
- We now specify all configuration options for a rule so long as is practical, so that linter updates don't yield any surprise config changes
- Oxlint uses different rule categories, and doesn't have certain rules enabled by default; we've combed through the rules and made sure they were enabled with any parent plugin's defaults.
- Oxlint includes built-in plugin ports from across the ESLint ecosystem, so we've enabled many more rules from those built-in plugins.
